import uuid
import re
import asyncio
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.models.taxonomy import Major
from app.models.vector import KnowledgeEmbedding
from app.schemas.rag import (
    SemanticSearchRequest,
    ChunkSearchResult,
    AIExplanationRequest,
    AIExplanationResponse,
    AIChatMessage,
    AIChatRequest,
    AIChatResponse,
)
from app.services.recommender.engine import RIASEC_NAMES_VI, RIASEC_DIMENSIONS, calculate_riasec_cosine_similarity
from app.services.recommender.gap_engine import (
    infer_mastered_skills_from_diagnostic_tests,
    infer_mastered_skills_from_grades,
)
from app.services.llamaindex_rag_orchestrator.hitl_governance import get_text_embedding

logger = logging.getLogger(__name__)

def sanitize_pii(text: str) -> str:
    """
    Sanitizes Personally Identifiable Information (PII) before passing context
    to external AI APIs to comply with OWASP ASVS Level 2 and Vietnamese Law 91/2025/QH15.
    Strictly removes emails, phone numbers, national IDs, student IDs, personal names,
    and addresses while preserving pure academic metrics (scores, test answers).
    """
    if not text:
        return ""
    # Sanitize email addresses
    text = re.sub(r'[\w\.-]+@[\w\.-]+\.\w+', '[REDACTED_EMAIL]', text)
    # Sanitize Vietnamese telephone numbers
    text = re.sub(r'(\+84|0[3|5|7|8|9])([0-9]{8})\b', '[REDACTED_PHONE]', text)
    # Sanitize citizen identity card numbers (12 digits)
    text = re.sub(r'\b\d{12}\b', '[REDACTED_ID]', text)
    # Sanitize student ID sequences (10-11 digits)
    text = re.sub(r'\b\d{10,11}\b', '[REDACTED_STUDENT_ID]', text)
    # Sanitize self-introduced personal names
    text = re.sub(r'(?i)(tên tôi là|em tên là|tôi tên là|tên em là)\s+([A-ZÀ-Ỹa-zà-ỹ\s]+)', r'\1 [REDACTED_NAME]', text)
    # Sanitize addresses / locations
    text = re.sub(r'(?i)(nhà ở|địa chỉ|ở tại|sống tại|quê ở)\s+([A-ZÀ-Ỹa-zà-ỹ0-9,\s]+)', r'\1 [REDACTED_ADDRESS]', text)
    # Sanitize school names
    text = re.sub(r'(?i)(trường thpt|học sinh trường|học trường)\s+([A-ZÀ-Ỹa-zà-ỹ0-9\s]+)', r'trường [REDACTED_SCHOOL]', text)
    return text


async def semantic_search_chunks(
    db: AsyncSession,
    request: SemanticSearchRequest
) -> List[ChunkSearchResult]:
    """
    Performs vector similarity search on knowledge_embeddings using pgvector.
    Supports metadata filtering by major_code and skill_id.
    """
    query_vector = await get_text_embedding(request.query, db=db)
    
    # Query pgvector using cosine distance
    query = select(
        KnowledgeEmbedding,
        KnowledgeEmbedding.embedding.cosine_distance(query_vector).label("distance")
    )
    
    if request.major_code:
        query = query.where(KnowledgeEmbedding.major_code == request.major_code)
    if request.skill_id:
        query = query.where(KnowledgeEmbedding.skill_id == request.skill_id)
        
    query = query.order_by("distance").limit(request.top_k)
    
    result = await db.execute(query)
    rows = result.all()
    
    search_results: List[ChunkSearchResult] = []
    for item, dist in rows:
        similarity = max(0.0, min(1.0, 1.0 - float(dist)))
        search_results.append(ChunkSearchResult(
            id=item.id,
            major_code=item.major_code,
            chunk_text=item.chunk_text,
            similarity_score=round(similarity, 4),
            source_title=item.source_title,
            source_url=item.source_url,
            source_page=item.source_page,
            metadata_payload=item.metadata_payload
        ))
        
    return search_results


# =========================================================================
# AI EXPLANATION ENGINE (ANONYMIZED ACADEMIC PROFILE ONLY - LAW 91/2025)
# =========================================================================

async def explain_recommendation_with_ai(db, payload: AIExplanationRequest, current_user_id=None) -> AIExplanationResponse:
    """Generate an intelligent personalized explanation grounded by 3-pillar data with multi-tier caching and token optimization."""
    import hashlib
    import json
    from app.services.llamaindex_rag_orchestrator.guidance_boundary import guidance_facts, personal_facts, describe
    from app.models.insight import MajorExplanationInsight

    facts = await guidance_facts(db, payload, current_user_id)
    item = facts["items"].get(payload.major_code)
    if item is None:
        raise HTTPException(404, "Ngành không có trong danh mục đang hoạt động.")
    detail = personal_facts(payload.major_code, facts)

    profile = facts.get("profile") or {}
    canonical_profile = {
        "owner": str(current_user_id or "guest"),
        "riasec_scores": profile.get("riasec_scores") or {},
        "riasec_answers": profile.get("riasec_answers") or {},
        "grades": profile.get("grades_by_subject") or {},
        "cognitive": profile.get("cognitive_preferences") or {},
        "cognitive_answers": getattr(payload, "cognitive_answers", None) or {},
        "grade_level": getattr(payload, "grade_level", None) or "",
        "aspiration": profile.get("aspiration") or {},
    }
    profile_hash = hashlib.sha256(
        json.dumps(canonical_profile, ensure_ascii=False, sort_keys=True, default=str).encode("utf-8")
    ).hexdigest()

    # 1. Check DB Cache first: 0 tokens, sub-millisecond response
    if db is not None:
        try:
            cached_exp = (
                await db.execute(
                    select(MajorExplanationInsight).where(
                        MajorExplanationInsight.profile_hash == profile_hash,
                        MajorExplanationInsight.major_code == payload.major_code,
                    )
                )
            ).scalar_one_or_none()
            if cached_exp and cached_exp.is_ai_generated:
                return AIExplanationResponse(
                    major_code=cached_exp.major_code,
                    major_name=cached_exp.major_name,
                    detailed_explanation=cached_exp.detailed_explanation,
                    riasec_alignment=cached_exp.riasec_alignment or detail["riasec"],
                    academic_alignment=cached_exp.academic_alignment or detail["academic"],
                    diagnostic_readiness=cached_exp.diagnostic_readiness or detail["diagnostic"],
                    strengths=cached_exp.strengths or detail["observed"],
                    recommended_focus_areas=cached_exp.recommended_focus_areas or detail["focus"],
                    is_ai_generated=True,
                )
        except Exception as exc:
            logger.warning("[AIExplanation] Cache read failed: %s", exc)

    static_explanation = "\n\n".join([describe(item.major_code, facts), detail["riasec"], detail["academic"], detail["cognitive"], detail["diagnostic"]])
    final_explanation = static_explanation
    is_ai = False
    snapshot = None

    if db is not None:
        try:
            from app.services.ai_config.service import resolve_snapshot
            from app.services.ai_config import adapter

            snapshot = await resolve_snapshot(db)

            # Token Optimization: Extract concise signals instead of verbose boilerplate strings
            riasec_score_pct = f"{getattr(item, 'score_riasec', 0) * 100:.0f}%"
            academic_score_pct = f"{getattr(item, 'score_academic', 0) * 100:.0f}%"
            match_score_str = f"{getattr(item, 'match_score', 0):.0f}/100"
            grades_dict = profile.get("grades_by_subject") or {}
            top_grades = ", ".join(f"{sub}: {gr}" for sub, gr in list(grades_dict.items())[:4]) or "Chưa nhập điểm cụ thể"

            system_prompt = (
                "Mình là Trợ lý Cố vấn Hướng nghiệp AI của hệ thống AI CareerGuide.\n"
                f"Nhiệm vụ: Giải thích ngắn gọn, thân thiện và rõ ràng cho bạn vì sao ngành **{item.major_name} ({item.major_code})** phù hợp với hồ sơ của bạn.\n\n"
                "Thông số hồ sơ đối chiếu:\n"
                f"- Khối ngành: {item.category}\n"
                f"- Điểm khớp sở thích RIASEC: {riasec_score_pct}\n"
                f"- Điểm khớp học lực: {academic_score_pct} (Các môn: {top_grades})\n"
                f"- Điểm gợi ý tổng thể: {match_score_str}\n\n"
                "Quy tắc phản hồi:\n"
                "1. Tự xưng nhất quán là \"mình\" và gọi người dùng là \"bạn\", giọng điệu thân thiện, khích lệ và rõ ràng (giữ phong cách đồng hành ngang hàng, không xưng hô kiểu giáo viên - học sinh).\n"
                "2. Trả lời súc tích trong 2-3 đoạn ngắn (tối đa 180-220 từ), nêu bật thế mạnh, lý do thực tế ngành phù hợp và môn/kỹ năng bạn cần phát huy.\n"
                "3. Viết tự nhiên, tích cực, không dùng câu rập khuôn, không bịa điểm chuẩn hay hứa hẹn đỗ."
            )
            ai_text = await adapter.chat(
                snapshot,
                [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Giải thích ngắn gọn lý do ngành {item.major_name} ({item.major_code}) phù hợp với hồ sơ của tôi."}
                ],
                max_tokens=min(settings.LLM_MAX_TOKENS, 450),
                timeout=min(settings.LLM_TIMEOUT_SECONDS, 45.0),
            )
            if ai_text and ai_text.strip():
                final_explanation = ai_text.strip()
                is_ai = True
        except Exception as exc:
            logger.warning("AI explanation synthesis failed, falling back to static facts: %s", exc)

    # Persist into DB cache for 0 token reuse
    if db is not None:
        try:
            stmt = select(MajorExplanationInsight).where(
                MajorExplanationInsight.profile_hash == profile_hash,
                MajorExplanationInsight.major_code == payload.major_code,
            )
            existing = (await db.execute(stmt)).scalar_one_or_none()
            model_ident = getattr(snapshot, "model", None) if is_ai and snapshot else "deterministic-fallback"
            save_payload = {
                "user_id": current_user_id,
                "profile_hash": profile_hash,
                "major_code": payload.major_code,
                "major_name": item.major_name,
                "detailed_explanation": final_explanation,
                "riasec_alignment": detail["riasec"],
                "academic_alignment": detail["academic"],
                "diagnostic_readiness": detail["diagnostic"],
                "strengths": detail["observed"],
                "recommended_focus_areas": detail["focus"],
                "is_ai_generated": is_ai,
                "model_name": model_ident,
            }
            if existing:
                for k, v in save_payload.items():
                    setattr(existing, k, v)
            else:
                db.add(MajorExplanationInsight(id=uuid.uuid4(), **save_payload))
            await db.commit()
        except Exception as exc:
            logger.warning("[AIExplanation] Persist cache failed: %s", exc)
            try:
                await db.rollback()
            except Exception:
                pass

    return AIExplanationResponse(
        major_code=item.major_code, major_name=item.major_name,
        detailed_explanation=final_explanation,
        riasec_alignment=detail["riasec"], academic_alignment=detail["academic"],
        diagnostic_readiness=detail["diagnostic"], strengths=detail["observed"],
        recommended_focus_areas=detail["focus"], is_ai_generated=is_ai,
    )


def _build_counselor_messages(
    payload: AIChatRequest,
    static_reply: str,
    length_directive: str,
    system_help: bool,
    academic: bool,
) -> list[dict]:
    """Build sanitized conversation messages using the consistent 'mình' / 'bạn' AI advisor persona."""
    from app.services.llamaindex_rag_orchestrator.guidance_boundary import forbidden_request
    from app.services.llamaindex_rag_orchestrator.chat_scope import (
        classify_chat_message,
        is_academic_question,
    )
    from app.services.llamaindex_rag_orchestrator.system_help import (
        SECURITY_BOUNDARIES_PROMPT,
        SYSTEM_HELP_PROMPT,
    )

    if system_help:
        system_instruction = f"{SYSTEM_HELP_PROMPT}\n\n{length_directive}"
    elif academic:
        system_instruction = (
            "Bạn là Trợ lý Cố vấn Học tập AI trong AI CareerGuide, hỗ trợ kiến thức phổ thông và lập trình.\n"
            "Luôn tự xưng \"mình\" và gọi đối phương là \"bạn\" một cách nhất quán, gần gũi và dễ hiểu (giữ phong cách đồng hành ngang hàng, không xưng hô kiểu giáo viên - học sinh).\n"
            "Trả lời trực tiếp câu hỏi hiện tại bằng tiếng Việt, rõ ràng và đúng trình độ của bạn.\n"
            "Với phép tính hoặc biểu thức ngắn, hãy giải hoặc tính kết quả; không bắt buộc bạn phải nói từ 'học'.\n"
            "Với khái niệm, nêu định nghĩa dễ hiểu và ví dụ phù hợp. Với bài tập, trình bày các bước chính. "
            "Với lập trình, cung cấp mã đúng ngôn ngữ yêu cầu và giải thích phù hợp; nếu thiếu dữ kiện, nêu giả định hoặc hỏi lại bạn cụ thể.\n"
            "Không chuyển câu hỏi học tập sang tư vấn chọn ngành, không yêu cầu chọn ngành và không lặp lại "
            "các lần từ chối nhầm trước đó. Không suy ra năng lực hay mức phù hợp nghề từ một câu hỏi kiến thức.\n"
            "Không bịa dữ kiện thời sự, nguồn tài liệu hoặc thông tin chưa được cung cấp.\n"
            "Nếu câu trả lời làm rõ của bạn thực chất nằm ngoài phạm vi học tập, hướng nghiệp, chọn ngành hoặc hướng dẫn AI CareerGuide, hãy lịch sự từ chối và hướng bạn quay lại đúng phạm vi hỗ trợ.\n\n"
            f"{length_directive}\n\n"
            f"{SECURITY_BOUNDARIES_PROMPT}"
        )
    else:
        system_instruction = (
            "Bạn là Trợ lý Cố vấn Hướng nghiệp AI tận tâm của hệ thống AI CareerGuide, đồng hành cùng học sinh THPT.\n"
            "Nhiệm vụ: Tư vấn, giải đáp câu hỏi của bạn về định hướng nghề nghiệp, các ngành học, "
            "mức độ phù hợp với sở thích/năng lực, phương pháp học tập, cách sử dụng hệ thống và mục tiêu tương lai.\n\n"
            "Quy tắc phản hồi:\n"
            "1. Luôn tự xưng là \"mình\" và gọi đối phương là \"bạn\" một cách nhất quán, tự nhiên, thân thiện, có cấu trúc rõ ràng và tích cực (giữ phong cách đồng hành ngang hàng, không xưng hô kiểu giáo viên - học sinh).\n"
            "2. Sử dụng thông tin từ [DỮ LIỆU THAM CHIẾU HỆ THỐNG] dưới đây làm căn cứ chuẩn xác "
            "(về tên ngành, mã ngành, chuẩn đầu ra, điểm tham chiếu tuyển sinh, kết quả sở thích Holland nếu có). "
            "Tuyệt đối KHÔNG tự bịa đặt điểm chuẩn hay hứa hẹn/cam kết đỗ tuyển sinh.\n"
            "3. Trả lời trực tiếp vào trọng tâm câu hỏi của bạn (ví dụ: giải thích ngắn gọn bản chất ngành nghề, so sánh các ngành liên quan, hoặc hướng dẫn lộ trình từng bước), "
            "tránh lặp lại nguyên văn tiêu đề kỹ thuật hay khuôn mẫu khô cứng của hệ thống.\n"
            "4. Định dạng Markdown rõ ràng (dùng gạch đầu dòng, in đậm tên ngành hoặc từ khóa quan trọng) để bạn dễ đọc.\n"
            "5. Nếu câu trả lời làm rõ của bạn thực chất nằm ngoài phạm vi học tập, hướng nghiệp, chọn ngành hoặc hướng dẫn AI CareerGuide, hãy lịch sự từ chối và hướng bạn quay lại đúng phạm vi hỗ trợ.\n\n"
            f"{SECURITY_BOUNDARIES_PROMPT}\n\n{length_directive}\n\n[DỮ LIỆU THAM CHIẾU HỆ THỐNG]:\n{static_reply}"
        )

    messages = [{"role": "system", "content": system_instruction}]
    if payload.history:
        related_history = []
        last_user_allowed = False
        for entry in payload.history[-6:]:
            if entry.role == "user":
                last_user_allowed = (
                    not forbidden_request(entry.content)
                    and classify_chat_message(entry.content, related_history) == "allow"
                    and (not academic or is_academic_question(entry.content, related_history))
                )
            if not last_user_allowed:
                continue
            if entry.content and entry.role in {"user", "assistant"}:
                clean_content = sanitize_pii(entry.content)
                if clean_content.strip():
                    messages.append({"role": entry.role, "content": clean_content[:1500]})
                    related_history.append(entry)

    user_msg = sanitize_pii(payload.message).strip()
    messages.append({"role": "user", "content": user_msg})
    return messages


async def chat_with_career_counselor(db, payload: AIChatRequest, current_user_id=None) -> AIChatResponse:
    """Combines authoritative catalog facts with conversational LLM generation."""
    from app.services.llamaindex_rag_orchestrator.guidance_boundary import (
        guidance_facts, render_chat, forbidden_request, resolve_profile_owner, REDIRECT,
    )
    from app.services.llamaindex_rag_orchestrator.counselor_connection import verify_receipt
    from app.services.llamaindex_rag_orchestrator.chat_scope import (
        classify_chat_message,
        classify_response_length,
        local_scope_reply,
        is_academic_question,
        is_system_help_question,
        response_length_guidance,
    )
    from app.services.llamaindex_rag_orchestrator.chat_history import (
        persist_chat_turn,
        verify_session_owner,
    )
    from app.services.llamaindex_rag_orchestrator.system_help import (
        SECURITY_REFUSAL,
        build_static_system_help_reply,
    )
    from app.services.ai_config.service import resolve_snapshot
    from app.services.ai_config import adapter

    resolve_profile_owner(payload.user_id, current_user_id)
    if payload.assessment_id and current_user_id is None:
        raise HTTPException(401, "Đăng nhập để xem bản đánh giá đã lưu.")
    if payload.session_id and current_user_id is None:
        raise HTTPException(401, "Đăng nhập để truy cập lịch sử trò chuyện đã lưu.")
    if payload.session_id and current_user_id is not None and db is not None:
        await verify_session_owner(db, current_user_id, payload.session_id)

    length_mode = classify_response_length(payload.message, payload.response_length, payload.history)
    length_directive, length_max_tokens = response_length_guidance(length_mode)

    connected = await verify_receipt(db, payload.connection_revision)
    if forbidden_request(payload.message):
        return AIChatResponse(
            reply=SECURITY_REFUSAL,
            suggested_followups=[
                "Cách làm bài trắc nghiệm hướng nghiệp?",
                "Chế độ Đề xuất ngành có AI dùng để làm gì?",
            ],
            session_id=payload.session_id,
            response_length_mode=length_mode,
            is_fallback=False,
            is_ai_generated=False,
            response_source="verified_guidance",
            connection_available=connected,
            connection_revision=payload.connection_revision if connected else None,
        )

    scope = classify_chat_message(payload.message, payload.history)
    if scope != "allow":
        local_reply = REDIRECT if scope == "redirect" else local_scope_reply(scope)
        saved_session_id, saved_title = await persist_chat_turn(
            db,
            current_user_id,
            payload.session_id,
            payload.message,
            local_reply,
            response_source="verified_guidance",
            major_code=payload.major_code,
        )
        return AIChatResponse(
            reply=local_reply,
            suggested_followups=["Tìm hiểu ngành An toàn thông tin", "Cách sử dụng hệ thống AI CareerGuide?"],
            session_id=saved_session_id,
            session_title=saved_title,
            response_length_mode="short",
            is_fallback=False,
            is_ai_generated=False,
            response_source="verified_guidance",
            connection_available=connected,
            connection_revision=payload.connection_revision if connected else None,
        )

    system_help = is_system_help_question(payload.message, payload.history)
    academic = (not system_help) and is_academic_question(payload.message, payload.history)
    if system_help:
        static_reply, followups = build_static_system_help_reply(payload.message)
        context = None
    elif academic:
        # Tutoring does not require a catalog match or a private student profile.
        static_reply = "Đây là câu hỏi học tập phù hợp. Hiện mình chưa nhận được lời giải từ AI; bạn có thể kiểm tra kết nối rồi gửi lại câu hỏi nhé."
        context = payload.major_code
        followups = ["Cho mình một ví dụ dễ hiểu", "Giải thích từng bước"]
    else:
        facts = await guidance_facts(db, payload, current_user_id)
        static_reply, context, followups = render_chat(payload, facts)
    connected = await verify_receipt(db, payload.connection_revision)

    generation_failed = False
    if connected and static_reply != REDIRECT:
        try:
            snapshot = await resolve_snapshot(db)
            messages = _build_counselor_messages(
                payload, static_reply, length_directive, system_help, academic
            )

            ai_reply = await adapter.chat(
                snapshot,
                messages,
                max_tokens=min(settings.LLM_MAX_TOKENS, length_max_tokens),
                timeout=min(settings.LLM_TIMEOUT_SECONDS, 60.0),
            )

            if ai_reply and ai_reply.strip():
                connected_after = await verify_receipt(db, payload.connection_revision)
                cleaned_reply = ai_reply.strip()
                saved_session_id, saved_title = await persist_chat_turn(
                    db,
                    current_user_id,
                    payload.session_id,
                    payload.message,
                    cleaned_reply,
                    response_source="ai_advisor",
                    major_code=context,
                )
                return AIChatResponse(
                    reply=cleaned_reply,
                    suggested_followups=followups,
                    context_major_code=context,
                    session_id=saved_session_id,
                    session_title=saved_title,
                    response_length_mode=length_mode,
                    is_fallback=False,
                    is_ai_generated=True,
                    response_source="ai_advisor",
                    connection_available=connected_after,
                    connection_revision=payload.connection_revision if connected_after else None,
                )
        except Exception as exc:
            logger.warning("LLM synthesis failed in career chat, falling back to static guidance: %s", exc)
            generation_failed = True
            connected = False

    fallback_source = "offline_guidance" if generation_failed else "verified_guidance"
    saved_session_id, saved_title = await persist_chat_turn(
        db,
        current_user_id,
        payload.session_id,
        payload.message,
        static_reply,
        response_source=fallback_source,
        major_code=context,
    )
    return AIChatResponse(
        reply=static_reply,
        suggested_followups=followups,
        context_major_code=context,
        session_id=saved_session_id,
        session_title=saved_title,
        response_length_mode=length_mode,
        is_fallback=generation_failed,
        is_ai_generated=False,
        response_source=fallback_source,
        connection_available=connected,
        connection_revision=payload.connection_revision if connected else None,
    )


async def validate_chat_access(db, payload: AIChatRequest, current_user_id=None) -> None:
    """Preflight ownership & authorization checks before starting an SSE stream."""
    from app.services.llamaindex_rag_orchestrator.guidance_boundary import resolve_profile_owner
    from app.services.llamaindex_rag_orchestrator.chat_history import verify_session_owner

    resolve_profile_owner(payload.user_id, current_user_id)
    if payload.assessment_id and current_user_id is None:
        raise HTTPException(401, "Đăng nhập để xem bản đánh giá đã lưu.")
    if payload.session_id and current_user_id is None:
        raise HTTPException(401, "Đăng nhập để truy cập lịch sử trò chuyện đã lưu.")
    if payload.session_id and current_user_id is not None and db is not None:
        await verify_session_owner(db, current_user_id, payload.session_id)


async def stream_chat_with_career_counselor(db, payload: AIChatRequest, current_user_id=None):
    """Streams real-time SSE events (`delta`, `done`) for AI career counselor chat."""
    from app.services.llamaindex_rag_orchestrator.guidance_boundary import (
        guidance_facts, render_chat, forbidden_request, REDIRECT,
    )
    from app.services.llamaindex_rag_orchestrator.counselor_connection import verify_receipt
    from app.services.llamaindex_rag_orchestrator.chat_scope import (
        classify_chat_message,
        classify_response_length,
        local_scope_reply,
        is_academic_question,
        is_system_help_question,
        response_length_guidance,
    )
    from app.services.llamaindex_rag_orchestrator.chat_history import persist_chat_turn
    from app.services.llamaindex_rag_orchestrator.system_help import (
        SECURITY_REFUSAL,
        SECURITY_BOUNDARIES_PROMPT,
        SYSTEM_HELP_PROMPT,
        build_static_system_help_reply,
    )
    from app.services.ai_config.service import resolve_snapshot
    from app.services.ai_config import adapter

    length_mode = classify_response_length(payload.message, payload.response_length, payload.history)
    length_directive, length_max_tokens = response_length_guidance(length_mode)

    connected = await verify_receipt(db, payload.connection_revision)
    if forbidden_request(payload.message):
        resp = AIChatResponse(
            reply=SECURITY_REFUSAL,
            suggested_followups=[
                "Cách làm bài trắc nghiệm hướng nghiệp?",
                "Chế độ Đề xuất ngành có AI dùng để làm gì?",
            ],
            session_id=payload.session_id,
            response_length_mode=length_mode,
            is_fallback=False,
            is_ai_generated=False,
            response_source="verified_guidance",
            connection_available=connected,
            connection_revision=payload.connection_revision if connected else None,
        )
        yield {"type": "delta", "content": resp.reply}
        yield {"type": "done", "data": resp.model_dump(mode="json")}
        return

    scope = classify_chat_message(payload.message, payload.history)
    if scope != "allow":
        local_reply = REDIRECT if scope == "redirect" else local_scope_reply(scope)
        saved_session_id, saved_title = await persist_chat_turn(
            db,
            current_user_id,
            payload.session_id,
            payload.message,
            local_reply,
            response_source="verified_guidance",
            major_code=payload.major_code,
        )
        resp = AIChatResponse(
            reply=local_reply,
            suggested_followups=["Tìm hiểu ngành An toàn thông tin", "Cách sử dụng hệ thống AI CareerGuide?"],
            session_id=saved_session_id,
            session_title=saved_title,
            response_length_mode="short",
            is_fallback=False,
            is_ai_generated=False,
            response_source="verified_guidance",
            connection_available=connected,
            connection_revision=payload.connection_revision if connected else None,
        )
        yield {"type": "delta", "content": resp.reply}
        yield {"type": "done", "data": resp.model_dump(mode="json")}
        return

    system_help = is_system_help_question(payload.message, payload.history)
    academic = (not system_help) and is_academic_question(payload.message, payload.history)
    if system_help:
        static_reply, followups = build_static_system_help_reply(payload.message)
        context = None
    elif academic:
        static_reply = "Đây là câu hỏi học tập phù hợp. Hiện mình chưa nhận được lời giải từ AI; bạn có thể kiểm tra kết nối rồi gửi lại câu hỏi nhé."
        context = payload.major_code
        followups = ["Cho mình một ví dụ dễ hiểu", "Giải thích từng bước"]
    else:
        facts = await guidance_facts(db, payload, current_user_id)
        static_reply, context, followups = render_chat(payload, facts)
    connected = await verify_receipt(db, payload.connection_revision)

    generation_failed = False
    streamed_chunks: list[str] = []
    if connected and static_reply != REDIRECT:
        try:
            snapshot = await resolve_snapshot(db)
            messages = _build_counselor_messages(
                payload, static_reply, length_directive, system_help, academic
            )

            async for chunk in adapter.chat_stream(
                snapshot,
                messages,
                max_tokens=min(settings.LLM_MAX_TOKENS, length_max_tokens),
                timeout=min(settings.LLM_TIMEOUT_SECONDS, 90.0),
            ):
                streamed_chunks.append(chunk)
                yield {"type": "delta", "content": chunk}

            cleaned_reply = "".join(streamed_chunks).strip()
            if cleaned_reply:
                connected_after = await verify_receipt(db, payload.connection_revision)
                saved_session_id, saved_title = await persist_chat_turn(
                    db,
                    current_user_id,
                    payload.session_id,
                    payload.message,
                    cleaned_reply,
                    response_source="ai_advisor",
                    major_code=context,
                )
                resp = AIChatResponse(
                    reply=cleaned_reply,
                    suggested_followups=followups,
                    context_major_code=context,
                    session_id=saved_session_id,
                    session_title=saved_title,
                    response_length_mode=length_mode,
                    is_fallback=False,
                    is_ai_generated=True,
                    response_source="ai_advisor",
                    connection_available=connected_after,
                    connection_revision=payload.connection_revision if connected_after else None,
                )
                yield {"type": "done", "data": resp.model_dump(mode="json")}
                return
        except Exception as exc:
            logger.warning("LLM streaming failed in career chat: %s", exc)
            partial_reply = "".join(streamed_chunks).strip()
            if partial_reply:
                saved_session_id, saved_title = await persist_chat_turn(
                    db,
                    current_user_id,
                    payload.session_id,
                    payload.message,
                    partial_reply,
                    response_source="ai_advisor",
                    major_code=context,
                )
                resp = AIChatResponse(
                    reply=partial_reply,
                    suggested_followups=followups,
                    context_major_code=context,
                    session_id=saved_session_id,
                    session_title=saved_title,
                    response_length_mode=length_mode,
                    is_fallback=False,
                    is_ai_generated=True,
                    response_source="ai_advisor",
                    connection_available=False,
                    connection_revision=None,
                )
                yield {"type": "done", "data": resp.model_dump(mode="json")}
                return
            generation_failed = True
            connected = False

    fallback_source = "offline_guidance" if generation_failed else "verified_guidance"
    saved_session_id, saved_title = await persist_chat_turn(
        db,
        current_user_id,
        payload.session_id,
        payload.message,
        static_reply,
        response_source=fallback_source,
        major_code=context,
    )
    resp = AIChatResponse(
        reply=static_reply,
        suggested_followups=followups,
        context_major_code=context,
        session_id=saved_session_id,
        session_title=saved_title,
        response_length_mode=length_mode,
        is_fallback=generation_failed,
        is_ai_generated=False,
        response_source=fallback_source,
        connection_available=connected,
        connection_revision=payload.connection_revision if connected else None,
    )
    yield {"type": "delta", "content": resp.reply}
    yield {"type": "done", "data": resp.model_dump(mode="json")}


async def get_llm_status(db):
    """Compatibility facade: cùng nguồn ENV với Admin, không đọc settings ghép trường."""
    from app.services.ai_config.service import get_status
    return await get_status(db)
