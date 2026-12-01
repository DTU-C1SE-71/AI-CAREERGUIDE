import uuid
from typing import Dict, List, Set, Tuple, Any
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.assessment import StudentDiagnosticTest
from app.models.taxonomy import Major, MajorSkill, SkillPrerequisite

# Standard domain-level subject mastery thresholds
SUBJECT_MASTERY_THRESHOLDS = {
    "Toán": {
        "SKILL_PRE_CALCULUS": 8.0,
        "SKILL_PRE_LOGIC_DISCRETE": 7.5,
        "SKILL_PRE_STAT_BASIC": 7.5,
    },
    "Vật lý": {
        "SKILL_PRE_PHYSICS_MECH": 8.0,
    },
    "Vật lí": {
        "SKILL_PRE_PHYSICS_MECH": 8.0,
    },
    "Hóa học": {
        "SKILL_PRE_CHEM_GEN": 8.0,
    },
    "Sinh học": {
        "SKILL_PRE_BIO_CELL": 8.0,
    },
    "Tiếng Anh": {
        "SKILL_PRE_ENG_ACADEMIC": 7.5,
    },
    "Ngữ văn": {
        "SKILL_PRE_VIET_ESSAY": 7.5,
    },
}


def infer_mastered_skills_from_grades(
    grades_by_subject: Dict[str, float],
) -> Set[str]:
    """
    Suggests foundation topics from grades; this compatibility helper does not verify mastery.
    Grade scale: 0.0 to 10.0.
    """
    mastered: Set[str] = set()
    if not grades_by_subject:
        return mastered

    for subject, grade in grades_by_subject.items():
        grade_val = float(grade)
        rules = SUBJECT_MASTERY_THRESHOLDS.get(subject, {})
        for skill_code, threshold in rules.items():
            if grade_val >= threshold:
                mastered.add(skill_code)

    return mastered


def infer_mastered_skills_from_diagnostic_tests(
    diagnostic_tests: List[Dict[str, Any]],
) -> Set[str]:
    """Use an explicit boolean verdict, otherwise require a declared score scale."""
    import math

    mastered: Set[str] = set()
    for test in diagnostic_tests or []:
        skill_code = str(test.get("skill_code") or "").strip()
        if not skill_code:
            continue
        verdict = test.get("is_passed")
        if isinstance(verdict, bool):
            if verdict:
                mastered.add(skill_code)
            continue
        score, scale = test.get("score"), test.get("score_scale")
        if (
            isinstance(score, bool)
            or not isinstance(score, (int, float))
            or not math.isfinite(score)
            or isinstance(scale, bool)
            or not isinstance(scale, (int, float))
            or scale not in (1, 10, 100)
        ):
            continue
        if 0 <= score <= scale and score / scale >= 0.7:
            mastered.add(skill_code)
    return mastered


def analyze_competency_gaps(
    required_major_skills: List[Dict[str, Any]],
    skill_prerequisites_map: Dict[str, List[str]],
    mastered_skill_codes: Set[str],
) -> Tuple[List[str], List[str], List[str]]:
    """
    Deterministic Competency Gap Analysis Engine.

    Arguments:
    - required_major_skills: List of dicts representing skills linked to the major:
        [{"skill_code": "SKILL_TAR_PROG_PYTHON", "name": "Lập trình Python", "skill_type": "TARGET", "importance": "MANDATORY"}, ...]
    - skill_prerequisites_map: Dict mapping skill_code -> list of prerequisite skill_codes.
    - mastered_skill_codes: Set of skill_codes already mastered by the student.

    Returns:
    - overall_competency_gaps: Combined list of missing skill names for display.
    - missing_prerequisites: List of missing prerequisite skill names.
    - missing_target_skills: List of missing target skill names.
    """
    missing_prerequisites: List[str] = []
    missing_target_skills: List[str] = []
    overall_gaps: List[str] = []

    seen_skills: Set[str] = set()

    for item in required_major_skills:
        code = item.get("skill_code", "")
        name = item.get("name", code)
        s_type = str(item.get("skill_type", "TARGET")).upper()

        if code in seen_skills:
            continue
        seen_skills.add(code)

        # 1. Check if prerequisite dependencies are satisfied
        prereqs = skill_prerequisites_map.get(code, [])
        for p_code in prereqs:
            if p_code not in mastered_skill_codes and p_code not in seen_skills:
                seen_skills.add(p_code)
                missing_prerequisites.append(p_code)
                overall_gaps.append(f"Kiến thức tiên quyết cần bổ sung: {p_code}")

        # 2. Check the skill itself
        if code not in mastered_skill_codes:
            if "PREREQUISITE" in s_type:
                missing_prerequisites.append(name)
                overall_gaps.append(f"Tiên quyết: {name}")
            else:
                missing_target_skills.append(name)
                overall_gaps.append(f"Kỹ năng mục tiêu: {name}")

    return overall_gaps, missing_prerequisites, missing_target_skills


async def get_student_major_skill_gaps(
    db: AsyncSession,
    user_id: uuid.UUID,
    major_code: str,
) -> Dict[str, Any]:
    """
    Performs deterministic Competency Gap Analysis for a student targeting a specific major_code.
    """
    major_query = (
        select(Major)
        .where(Major.major_code == major_code, Major.is_active == True)
        .options(selectinload(Major.major_skills).selectinload(MajorSkill.skill))
    )
    major_res = await db.execute(major_query)
    major = major_res.scalar_one_or_none()
    if not major:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Major with code {major_code} not found.",
        )

    from app.services.recommender.service import resolve_assessment_evidence

    profile = await resolve_assessment_evidence(db, user_id)
    raw_grades = profile["grades_by_subject"]

    diag_res = await db.execute(
        select(StudentDiagnosticTest).where(StudentDiagnosticTest.user_id == user_id)
    )
    diag_tests = list(diag_res.scalars().all())

    from app.services.recommender.readiness import validate_readiness_grades

    valid_grades = validate_readiness_grades(raw_grades)["scores"]
    suggested_foundation = infer_mastered_skills_from_grades(valid_grades)
    mastered: Set[str] = set()
    diag_mastered = infer_mastered_skills_from_diagnostic_tests(
        [
            {"skill_code": d.skill_code, "score": d.score, "is_passed": d.is_passed}
            for d in diag_tests
        ]
    )
    mastered.update(diag_mastered)

    prereq_res = await db.execute(
        select(SkillPrerequisite).options(
            selectinload(SkillPrerequisite.skill),
            selectinload(SkillPrerequisite.prerequisite_skill),
        )
    )
    prereqs = list(prereq_res.scalars().all())
    prereq_map: Dict[str, List[str]] = {}
    for p in prereqs:
        t_code = p.skill.skill_code if p.skill else ""
        s_code = p.prerequisite_skill.skill_code if p.prerequisite_skill else ""
        if t_code and s_code:
            prereq_map.setdefault(t_code, []).append(s_code)

    major_skills_list = [
        {
            "skill_code": ms.skill.skill_code,
            "name": ms.skill.name,
            "skill_type": ms.skill.skill_type.value
            if hasattr(ms.skill.skill_type, "value")
            else str(ms.skill.skill_type),
            "importance": ms.importance_level,
        }
        for ms in major.major_skills
        if ms.skill
    ]

    overall_gaps, missing_pre, missing_tar = analyze_competency_gaps(
        required_major_skills=major_skills_list,
        skill_prerequisites_map=prereq_map,
        mastered_skill_codes=mastered,
    )

    return {
        "user_id": user_id,
        "major_code": major_code,
        "major_name": major.name,
        "mastered_skills": sorted(list(mastered)),
        "suggested_foundation": sorted(suggested_foundation),
        "skill_evidence_status": (
            "ASSESSED"
            if any(isinstance(d.is_passed, bool) for d in diag_tests)
            else "UNASSESSED"
        ),
        "requirements_status": "DECLARED" if major_skills_list else "UNKNOWN",
        "competency_gaps": overall_gaps,
        "missing_prerequisites": missing_pre,
        "missing_target_skills": missing_tar,
        "has_gap": len(overall_gaps) > 0,
        "readiness_summary": (
            f"Có {len(mastered)} kỹ năng đạt theo bài chẩn đoán. "
            f"Còn {len(missing_pre)} mục tiên quyết và {len(missing_tar)} kỹ năng mục tiêu cần kiểm tra hoặc học thêm."
            if major_skills_list
            else "Danh mục chưa khai báo kỹ năng yêu cầu; chưa thể kết luận sẵn sàng."
        ),
    }
