# AI CareerGuide — Tài Liệu Kỹ Thuật & Đặc Tả Hệ Thống (Single Source of Truth)

> **Dự án:** Capstone Project 1 (`CMU-SE 450` · Nhóm `C1SE.71`) — International School, Duy Tan University  
> **Nhánh đối soát:** `main` (cập nhật ngày `01/12/2026` · Thời gian Capstone 1: `28/07/2026 – 26/12/2026` · Triển khai 4 Sprint: `14/09/2026 – 12/12/2026`)  
> **Liên kết chính thức:** [Google Drive Tài liệu](https://drive.google.com/drive/folders/1_stC-6Y1rjGCJpCY3TQORdeRVLiuE_TO?usp=drive_link) · [Bảng quản lý Trello](https://trello.com/b/4XEY0S2O/ai-careerguide) · [GitHub](https://github.com/DTU-C1SE-71/AI-CAREERGUIDE) · [Web Production](https://aicareerguide.tech/)  
> **Nguyên tắc tài liệu:** Tài liệu này là **Nguồn sự thật duy nhất (Single Source of Truth)** của toàn bộ hệ thống AI CareerGuide, được hợp nhất và kiểm chứng trực tiếp đối chiếu 1-1 với mã nguồn thực tế trên nhánh `main`, kết quả chạy kiểm thử/build thực tế và cấu hình triển khai hiện hành.

---

## Mục Lục

1. [Phạm Vi Đối Soát Trên Nhánh `main`](#1-phạm-vi-đối-soát-trên-nhánh-main)
2. [Tóm Tắt Điều Hành & Bằng Chứng Kiểm Thử / Build Thực Tế](#2-tóm-tắt-điều-hành--bằng-chứng-kiểm-thử--build-thực-tế)
3. [Phân Loại Toàn Bộ Tính Năng Hệ Thống (4 Nhóm)](#3-phân-loại-toàn-bộ-tính-năng-hệ-thống-4-nhóm)
   - [3.1. Nhóm 1 — Hoạt Động Bình Thường (Working & Verified)](#31-nhóm-1--hoạt-động-bình-thường-working--verified)
   - [3.2. Nhóm 2 — Hoạt Động Có Điều Kiện (Phụ Thuộc ENV & Cơ Chế Fallback)](#32-nhóm-2--hoạt-động-có-điều-kiện-phụ-thuộc-env--cơ-chế-fallback)
   - [3.3. Nhóm 3 — Hạn Chế Đã Biết & Định Hướng Phát Triển Tương Lai](#33-nhóm-3--hạn-chế-đã-biết--định-hướng-phát-triển-tương-lai)
   - [3.4. Nhóm 4 — Đã Loại Bỏ / Ngừng Áp Dụng Trong Phiên Bản Hiện Tại](#34-nhóm-4--đã-loại-bỏ--ngừng-áp-dụng-trong-phiên-bản-hiện-tại)
4. [Danh Mục Đầy Đủ Các AI Agent & Dịch Vụ AI](#4-danh-mục-đầy-đủ-các-ai-agent--dịch-vụ-ai)
   - [4.1. Bảng Tổng Hợp 9 AI Agent & Pipeline](#41-bảng-tổng-hợp-9-ai-agent--pipeline)
   - [4.2. Cơ Chế Bảo Vệ AI, Chống Tiêm Lệnh & Chống Bịa Đặt](#42-cơ-chế-bảo-vệ-ai-chống-tiêm-lệnh--chống-bịa-đặt)
5. [Công Nghệ, Kiến Trúc, Cơ Sở Dữ Liệu & Hạ Tầng Triển Khai](#5-công-nghệ-kiến-trúc-cơ-sở-dữ-liệu--hạ-tầng-triển-khai)
   - [5.1. Công Nghệ & Phiên Bản Chính Xác (Từ Manifest)](#51-công-nghệ-và-phiên-bản-chính-xác-từ-manifest)
   - [5.2. Kiến Trúc Tổng Thể & Bản Đồ Router / Giao Diện](#52-kiến-trúc-tổng-thể--bản-đồ-router--giao-diện)
   - [5.3. Cơ Sở Dữ Liệu (25 Bảng, 4 ENUM & 9 Migration)](#53-cơ-sở-dữ-liệu-25-bảng-4-enum--9-migration)
   - [5.4. Hạ Tầng Triển Khai, SEO & CI/CD](#54-hạ-tầng-triển-khai-seo--cicd)
6. [Hệ Thống Thuật Toán, Công Thức Toán Học, Hằng Số & Cơ Sở Lý Thuyết / Pháp Lý](#6-hệ-thống-thuật-toán-công-thức-toán-học-hằng-số--cơ-sở-lý-thuyết--pháp-lý)
   - [6.1. Tổng Hợp 3 Trụ Cột & Cơ Chế Tái Chuẩn Hóa Quan Sát](#61-tổng-hợp-3-trụ-cột--cơ-chế-tái-chuẩn-hóa-quan-sát)
   - [6.2. Trụ Cột 1 — Holland RIASEC Mở Rộng](#62-trụ-cột-1--holland-riasec-mở-rộng)
   - [6.3. Trụ Cột 2 — Năng Lực Học Thuật Z-Score Gaussian CDF & Ngưỡng Sàn Bộ GD&ĐT](#63-trụ-cột-2--năng-lực-học-thuật-z-score-gaussian-cdf--ngưỡng-sàn-bộ-gdđt)
   - [6.4. Trụ Cột 3 — Ma Trận Nhận Thức Bất Đối Xứng PA3-10 v2.0](#64-trụ-cột-3--ma-trận-nhận-thức-bất-đối-xứng-pa3-10-v20)
   - [6.5. Thuật Toán HA-GAE v3.1 & Công Thái Học Thông Tư 10/2020](#65-thuật-toán-ha-gae-v31--công-thái-học-thông-tư-102020)
   - [6.6. Cổng Chặn PA3 Sub-facet Veto Gate (18 Quy Tắc)](#66-cổng-chặn-pa3-sub-facet-veto-gate-18-quy-tắc)
   - [6.7. Phễu 2 Tầng, Đa Dạng Hóa 40%, Xu Hướng & Khớp Nguyện Vọng](#67-phễu-2-tầng-đa-dạng-hóa-40-xu-hướng--khớp-nguyện-vọng)
   - [6.8. Cơ Sở Lý Thuyết Khoa Học & Quy Chuẩn Pháp Lý](#68-cơ-sở-lý-thuyết-khoa-học--quy-chuẩn-pháp-lý)
7. [Hướng Dẫn Cài Đặt, Biến Môi Trường, Chạy Cục Bộ & Kiểm Thử](#7-hướng-dẫn-cài-đặt-biến-môi-trường-chạy-cục-bộ--kiểm-thử)
8. [Nhật Ký Rà Soát Sai Lệch & Quy Hoạch Lưu Trữ Tài Liệu Cũ](#8-nhật-ký-rà-soát-sai-lệch--quy-hoạch-lưu-trữ-tài-liệu-cũ)

---

## 1. Phạm Vi Đối Soát Trên Nhánh `main`

- **Kho mã nguồn:** `DTU-C1SE-71/AI-CAREERGUIDE` (nhánh `main`).
- **Phạm vi kiểm tra trực tiếp:**
  - Toàn bộ mã nguồn Backend (`backend/app/main.py`, `backend/app/core/`, `backend/app/db/`, `backend/app/models/`, `backend/app/schemas/`, `backend/app/modules/assessment/`, 7 dịch vụ + module `ai_config` trong `backend/app/services/`, `backend/scripts/`, `backend/tests/` gồm `33` tệp `test_*.py`).
  - Toàn bộ mã nguồn Frontend (`frontend/package.json`, `frontend/index.html`, `frontend/vercel.json`, `frontend/vite.config.ts`, `frontend/public/`, `frontend/src/`, `frontend/tests/` gồm `5` tệp `*.test.ts`, `frontend/e2e/` gồm `4` tệp `*.spec.ts`).
  - Hạ tầng triển khai & CI (`.github/workflows/ci.yml`, `docker-compose.yml`, `docker-compose.dev.yml`, `backend/Dockerfile`, `backend/railway.toml`, `.env.example`, `render.yaml`, `backend/Procfile`, `vercel.json`).
  - Toàn bộ tài liệu Markdown hiện hữu trong repo nhằm phân tách giữa sự thật mã nguồn hiện tại và tài liệu lịch sử lỗi thời.

---

## 2. Tóm Tắt Điều Hành & Bằng Chứng Kiểm Thử / Build Thực Tế

**AI CareerGuide** là nền tảng tư vấn hướng nghiệp thuần túy giải thích được (*Pure Vocational Guidance — Explainable AI*) dành cho học sinh THPT Việt Nam. Triết lý cốt lõi của hệ thống là **tách biệt hoàn toàn tính toán điểm số toán học tất định khỏi AI sinh**, **không đưa yếu tố học phí hay vị trí địa lý vào bộ lọc/xếp hạng**, và **đóng fail-closed** hoặc hạ cấp an toàn về kết quả tất định khi thiếu thông tin cấu hình AI/dịch vụ ngoài.

### Bằng chứng kiểm thử & build chạy trực tiếp trên nhánh `main` (`01/12/2026`)

| Tầng kiểm thử | Lệnh thực thi chính xác | Kết quả thực tế quan sát | Ghi chú phạm vi |
| :--- | :--- | :--- | :--- |
| **Backend Pytest (Toàn bộ 33 tệp)** | `python -m pytest -v --tb=short` | **PASS (Exit 0): 606 passed, 5 skipped, 0 failed** | Toàn bộ 611 test được thu thập & thực thi xanh; 5 skipped thuộc `test_postgres_acceptance.py` (chỉ chạy khi đặt `AUDIT_TEST_DATABASE_URL` trỏ PostgreSQL `pgvector` loopback). |
| **Frontend Typecheck** | `cd frontend && npx tsc -b --noEmit --pretty false` | **PASS (Exit 0, 0 lỗi)** | Kiểm tra chặt toàn bộ `frontend/src`. |
| **Frontend Unit Tests** | `cd frontend && npm test` (`node --experimental-strip-types --test tests/*.test.ts`) | **PASS: 29/29 passed, 0 failed, 0 skipped** | Chạy bằng Node native test runner trên 5 file (`ai-connection-cache`, `ai-disclaimer-note`, `assessment-evidence`, `catalog-pages`, `chat-session-state`). |
| **Frontend Lint** | `cd frontend && npm run lint` (`oxlint`) | **PASS: 0 errors, 24 warnings** | Quét 90 file, 116 rule; 24 cảnh báo thuộc `react/only-export-components`, `react/set-state-in-effect` & `react/static-components`. |
| **Frontend Production Build** | `cd frontend && npm run build` (`tsc -b && vite build`) | **PASS (Exit 0, 3250 modules)** | Vite `v8.3.5` đóng gói thành công. |
| **Frontend Playwright E2E** | `cd frontend && npm run test:e2e` (chạy trên `vite preview :18766` với API mock cô lập) | **PASS: 15/15 passed, 0 failed (38.6s)** | Đã cập nhật toàn bộ **4** tệp `.spec.ts` (`admin-and-student`, `chat-session`, `major-catalog`, `profile-recommendation`) khớp đúng UI hiện hành trên `main`. |
| **GitHub Actions CI** | `.github/workflows/ci.yml` | **Đã chuẩn hóa toàn diện trên cấu hình CI** | Job `frontend-build` chạy đủ `tsc`, `npm test`, `npm run lint`, `npm run build`; job `backend-test` chạy toàn bộ `python -m pytest backend/tests -v --tb=short`. |

---

## 3. Phân Loại Toàn Bộ Tính Năng Hệ Thống (4 Nhóm)

### 3.1. Nhóm 1 — Hoạt Động Bình Thường (Working & Verified)

| Phân hệ | Tính năng hoạt động ổn định | Vị trí mã nguồn chính |
| :--- | :--- | :--- |
| **Xác thực & Tài khoản** | Đăng ký/đăng nhập Email + Mật khẩu (**Argon2id** `t=3, m=64MiB, p=2`), chính sách mật khẩu mạnh, JWT `HS256` (24h), RBAC (`STUDENT`/`ADMIN`), lưu đồng thuận Luật 91/2025/QH15 (`user_consents`), cô lập dữ liệu chéo giữa người dùng, cập nhật hồ sơ (`PUT /identity/profile`). | `backend/app/services/identity/`, `backend/app/core/security.py`, `frontend/src/pages/Login.tsx`, `UserProfileModal.tsx` |
| **Khảo sát 3 bước** | Phục vụ bộ đề `RIASEC_COG_V2_10` (**30 câu RIASEC** kèm **30 ảnh cục bộ** `R1..C5.jpg` + **10 câu Tư duy PA3-10 v2.0** `COG_V2_1..10`; vẫn hỗ trợ giải mã ngược các bài nộp lịch sử dùng `COG_1..8`), kiểm tra hợp lệ **18 tổ hợp môn**, cổng bắt buộc đăng nhập & hoàn tất 3 bước, lưu/sửa/xóa bài nộp (`assessment` & `modules/assessment`), lịch sử làm bài. | `backend/app/services/assessment/`, `backend/app/modules/assessment/`, `frontend/src/pages/AssessmentWizard.tsx`, `frontend/src/utils/assessmentEvidence.ts` |
| **Đề xuất XAI & Phễu 2 tầng** | Tính điểm tất định **3 Trụ cột**, **HA-GAE v3.1** (trọng số thích ứng theo khối lớp, trung lập giới tính, lưu ý Thông tư 10/2020), **18 quy tắc PA3 Sub-facet Veto Gate**, ngưỡng sàn Bộ GD&ĐT, Phễu 2 tầng (`REACH / TARGET / SAFETY`), Radar Chart, giải thích XAI, cache `RecommendationSnapshot` (tối đa 5/user) tự hủy khi sửa bài khảo sát. | `backend/app/services/recommender/engine.py`, `horizon_gender_engine.py`, `subfacet_gate.py`, `service.py`, `frontend/src/pages/Dashboard.tsx`, `TwoTierFunnelRecommendation.tsx`, `RiasecRadarChart.tsx` |
| **Danh mục 435 ngành & Chi tiết ngành** | Tra cứu **435 ngành cấp IV** (**24 nhóm lĩnh vực**, **77 nhóm 4 chữ số** trong `moet_taxonomy_active.json`) theo **Thông tư 74/2026/TT-BGDĐT** (và được Admin cập nhật qua nhập Excel khi Bộ GD&ĐT ban hành thông tư mới), thống kê live (`catalog-stats`), trang chi tiết ngành (`MajorDetail.tsx`), đánh dấu ngành cục bộ, tải mẫu Excel chuẩn (`MOET_Major_Import_Template_Standard.xlsx`), nhập Excel/CSV (giới hạn 10MB, chặn học phí/địa điểm). | `backend/app/services/taxonomy/`, `frontend/src/pages/Home.tsx`, `MajorsCatalog.tsx`, `MajorDetail.tsx`, `AdminImportPage.tsx` |
| **Khớp nguyện vọng tất định** | Phân tích nghề nghiệp mơ ước đối chiếu với `43` nghề nghiệp phổ biến ánh xạ mã ngành Bộ GD&ĐT (`ATOMIC_CAREERS`), `RELATED_PATHS` (`43` mục), cổng readiness (`READY_REFERENCE / NEEDS_IMPROVEMENT / UNKNOWN`) và cảnh báo Sub-facet Veto. | `backend/app/services/recommender/aspiration_agent.py`, `readiness.py` |
| **Trợ lý AI Navi (Khung lõi & Lưu lịch sử)** | Bắt buộc đăng nhập, kiểm soát quyền sở hữu phiên chat (`chat_sessions`/`chat_messages`), cổng chặn 3 lớp chống Prompt Injection, 5 chế độ suy luận (`auto/low/medium/high/extra_high`), SSE streaming thời gian thực + tự động dự phòng REST JSON, chọn ngữ cảnh 435 ngành, đính kèm điểm số, nút dừng tạo câu trả lời. | `backend/app/services/llamaindex_rag_orchestrator/`, `frontend/src/pages/AIChatAdvisor.tsx` |
| **Quản trị HITL & Cấu hình AI Read-only** | Hàng đợi duyệt HITL với khóa bản ghi (`SELECT ... FOR UPDATE` + Compare-And-Swap `_record_conditions` 409 + timeout 60s), xem danh mục & tái tạo/xóa cache `MajorInsight`, xem trạng thái cấu hình AI Runtime **chỉ đọc từ ENV** (`GET /v1/admin/ai-config`), trang quản trị `/admin/*` tách layout riêng. | `hitl_governance.py`, `ai_config/router.py`, `frontend/src/pages/Admin*.tsx` |
| **SEO & Bảo vệ định tuyến** | `robots.txt`, `sitemap.xml`, `google8e349acc07ad1d88.html`, OpenGraph/JSON-LD (`index.html`), phân quyền `PrivateRoute`, `StudentRoute`, `AdminRoute`, `RecommendationsRoute`. | `frontend/public/`, `frontend/index.html`, `frontend/src/routes/` |

### 3.2. Nhóm 2 — Hoạt Động Có Điều Kiện (Phụ Thuộc ENV & Cơ Chế Fallback)

| Tính năng | Điều kiện ENV / Hạ tầng bắt buộc | Cơ chế Fallback / Hạ cấp an toàn |
| :--- | :--- | :--- |
| **Sinh văn bản AI (Navi prose, `MajorInsight`, `StudentSkillInsight`, `AspirationAI`, `MajorExplanation`, `TrendAgent` tinh chỉnh tier)** | Cần `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` hợp lệ và probe kết nối (`POST /rag-governance/chat/connection`) trả `available: true` + `revision_token`. | Mọi màn hình người dùng tự động hạ cấp về kết quả tất định có sẵn (`is_ai_generated: false`, `offline_guidance` / `verified_guidance`, `macro_suggested_tier`). Riêng chat composer trên UI khóa nút gửi kèm banner `"Chưa kết nối"` và nút thử lại thủ công. |
| **Tìm kiếm ngữ nghĩa (`semantic-search`) & Duyệt luồng tri thức học thuật (`STREAM_B_ROADMAP`)** | Cần `LLM_API_KEY`, `EMBEDDING_MODEL` (`text-embedding-3-small`, 1536 chiều) và PostgreSQL có extension `pgvector`. *(Lưu ý: `STREAM_B_ROADMAP` là tên enum nội bộ cho các đoạn tri thức học thuật/giáo trình RAG trong HITL staging, không phải tính năng lộ trình học tập của học sinh.)* | Đóng **fail-closed**: trả `HTTP 409 UNCONFIGURED_CREDENTIAL` hoặc `503` (tuyệt đối không sinh vector ngẫu nhiên/giả). |
| **AI Trend Hunter Agent (`POST /taxonomy/trend-agent/run`)** | Cần `TAVILY_API_KEY` để tìm qua Tavily Web Search và `LLM_API_KEY` để tinh chỉnh cấp độ (`TIER_1/2/3`). | Không có `TAVILY_API_KEY` vẫn chạy bình thường qua **Google News RSS + Bing News RSS**. Không có LLM thì giữ tier tất định `macro_suggested_tier`. Nếu run lỗi, UI báo `role="alert"` và giữ nguyên DB cũ. |
| **Gửi Email OTP (Đăng ký & Quên mật khẩu)** | Thử tuần tự theo chuỗi ưu tiên: (1) `MAIL_WEBHOOK_URL` (+ `MAIL_WEBHOOK_SECRET`), (2) `BREVO_API_KEY` (+ `SMTP_FROM_EMAIL`), (3) `SMTP_HOST`/`SMTP_USER`/`SMTP_PASSWORD`, (4) `RESEND_API_KEY`. | Ở môi trường `development`/`test` ghi log `[DEV OTP]` (`dev_log`); ở `production` đóng **fail-closed (`HTTP 503`)**. |
| **Đăng nhập Google OAuth 2.0** | `POST /google-login` cần `GOOGLE_CLIENT_ID` (xác thực RS256 qua JWKS); `POST /google/callback` cần thêm `GOOGLE_CLIENT_SECRET`; FE dùng `VITE_GOOGLE_CLIENT_ID`. | Popup Google `onError` trên FE chuyển sang full-page OAuth redirect (`redirectToGoogleOAuth()`). Nếu BE thiếu cấu hình trả `HTTP 503`. |
| **Kiểm thử PostgreSQL `pgvector` & Bootstrap Admin** | `test_postgres_acceptance.py` yêu cầu `AUDIT_TEST_DATABASE_URL` trỏ tới loopback PG16/17; `scripts/init_db.py` chỉ tạo Admin khi có `BOOTSTRAP_ADMIN_EMAIL` + `BOOTSTRAP_ADMIN_PASSWORD` (`>= 8` ký tự). | Nếu thiếu `AUDIT_TEST_DATABASE_URL`, 5 test PG bị skip; nếu chạy cục bộ không set Postgres ngoài Docker, `database.py` dùng SQLite fallback. |
| **Cho phép LLM nội bộ (`AI_LOCAL_ALLOWED_BASE_URLS`)** | Chỉ có hiệu lực khi `ENVIRONMENT` thuộc `{"test", "development"}`. | Ở `production`, mọi URL nội bộ/loopback/private IP đều bị SSRF DNS-pinning chặn cứng. |
| **Kết nối API Frontend ↔ Backend** | Production proxy `/api/*` tới Railway (`frontend/vercel.json`); local dev proxy tới `API_PROXY_TARGET \|\| http://127.0.0.1:8000`. | `AssessmentWizard` lưu tạm bản nháp `LOCAL_ONLY` vào `localStorage` nếu `POST /assessment/submit` lỗi; `Home.tsx` hiển thị `"—"` nếu `/catalog-stats` lỗi. |

### 3.3. Nhóm 3 — Hạn Chế Đã Biết & Định Hướng Phát Triển Tương Lai

> [!NOTE]
> Trong đợt hoàn thiện ngày `29/11/2026`, toàn bộ mã nguồn thử nghiệm Lộ trình học tập (`roadmap`) và các lỗi test/CI/bug đã được xử lý triệt để, đạt **0 lỗi** trên cả Backend pytest lẫn Frontend build/unit/E2E. Các mục dưới đây phản ánh **ranh giới phạm vi chủ đích của Capstone 1** cùng vài tồn đọng kỹ thuật nhẹ còn lại:

| STT | Thành phần / Giới hạn phạm vi | Phân tích & Lý do kỹ thuật | Định hướng xử lý / Tương lai |
| :---: | :--- | :--- | :--- |
| **1** | **Tính năng Lộ trình học tập cá nhân hóa theo tuần (Chưa phát triển trong Capstone 1)** | Được **giới hạn ngoài phạm vi (Out-of-Scope) có chủ đích** ngay từ thiết kế Capstone 1 nhằm dồn toàn bộ nguồn lực vào chất lượng chẩn đoán XAI 3 Trụ cột, Danh mục 435 ngành theo Thông tư 74/2026/TT-BGDĐT, HITL Governance và Trợ lý AI Navi. Mã nguồn thử nghiệm lộ trình cũ đã được gỡ bỏ sạch ở cả FE & BE (không phải tính năng làm dở hay bỏ ngang). | Sẽ được thiết kế và phát triển trọn vẹn ở các phiên bản tương lai (với lộ trình học tập theo học kỳ/kỹ năng thực chứng và theo dõi tiến độ). |
| **2** | **Số `435` viết cứng trên một số nhãn FE & `?limit=1000`**<br>`Dashboard.tsx`, `Login.tsx`, `AIChatAdvisor.tsx`, `index.html`, `MajorsCatalog.tsx:36` | Một số nhãn UI/meta vẫn ghi `"435 ngành"` thay vì đọc động từ `/taxonomy/catalog-stats`; `MajorsCatalog.tsx` fetch 1 trang `?limit=1000`. | Đồng bộ đếm động từ `catalog-stats` và dùng `loadCatalogPages` phân trang khi danh mục vượt 1000 ngành. |
| **3** | **Middleware ghi log chưa gắn vào `app`**<br>`backend/app/middleware/logging.py:10`, `backend/app/main.py` | `RequestLoggingMiddleware` (thêm header `X-Process-Time-Ms`) đã cài đặt nhưng chưa được gọi `app.add_middleware(...)` trong `main.py`. | Gắn middleware vào `main.py` hoặc dọn bỏ nếu không dùng. |
| **4** | **Docstring/tên alias legacy còn giữ để tương thích ngược**<br>`backend/app/modules/assessment/models.py`, `backend/app/models/taxonomy.py`, `backend/app/schemas/taxonomy.py`, `backend/app/services/taxonomy/router.py:82` | Các docstring/comment ở `assessment/models.py` (`:23,26-27,31,71,89,117,224,239-240`) đã được đồng bộ sang `PA3-10 v2.0` (`10` câu, `xp_earned=1200`). Một số định danh legacy như `POST /taxonomy/sync-tt09` (thực tế đồng bộ dữ liệu TT74/2026) hoặc tên file `assessment_questions_v1_8.json` vẫn giữ để tránh phá vỡ hợp đồng gọi API/script cũ. | Giữ alias tương thích ngược trong Capstone 1; xem xét đổi tên ở kỳ bảo trì API v2. |
| **5** | **Một số file & gói NPM mồ côi không còn dùng ở UI**<br>`ModelQuickSelect.tsx`, `constants/aiModels.ts`, `frontend/package.json` | Còn 6 gói npm cũ (`jspdf`, `html2canvas`, `xlsx`, `pngjs`, `@xyflow/react`, `@tanstack/react-query`) chưa gỡ khỏi `package.json`, kèm 24 warning `oxlint`. | Gỡ bỏ các gói không sử dụng trong đợt bảo trì tối ưu bundle. |
| **6** | **`TrendAgentPanel.tsx` bỏ qua bước duyệt nháp**<br>`frontend/src/components/admin/TrendAgentPanel.tsx:226` | FE gửi cứng `auto_save: true` khi gọi `POST /trend-agent/run`, bỏ qua cơ chế lưu nháp (`auto_save=False`, `pending_save: true`). | Cho phép chọn `auto_save: false` để Admin duyệt nháp trước khi bấm Lưu. |
| **7** | **Tồn tại file cấu hình hạ tầng legacy**<br>`render.yaml`, `backend/Procfile` | Vẫn còn file Render/Heroku cũ song song với luồng triển khai chuẩn (Vercel FE `frontend/vercel.json` / `vercel.json` → Railway BE `backend/railway.toml`). | Đánh dấu legacy rõ ràng (hoặc gỡ khi kết thúc dự án) để tránh nhầm lẫn khi deploy. |

### 3.4. Nhóm 4 — Đã Loại Bỏ / Ngừng Áp Dụng Trong Phiên Bản Hiện Tại

Các thành phần dưới đây **KHÔNG CÒN tồn tại** trong mã nguồn và giao diện hiện tại:

1. **7 bảng CSDL cũ đã bị xóa vĩnh viễn qua Migration `008` & `009`:** `student_assessments`, `student_grades`, `recommendation_histories`, `ai_runtime_config`, `ai_config_audit` (Migration `008`); `student_roadmap_progress`, `major_roadmaps` (Migration `009`).
2. **Toàn bộ chức năng sửa / lưu / kiểm thử / hiện lại API Key AI trên DB:** Đã xóa các route `PUT/POST /admin/ai-config`, `POST /rag-governance/update-llm-config`, `POST /rag-governance/test-llm-connection` và tính năng "Hiện key 15s" (`reveal_supported = False`). Trang `/admin/ai-settings` (`LLMConnectionPanel.tsx`) hiện **chỉ đọc (Read-only)** trạng thái từ `ENV`.
3. **Các route nạp tri thức Two-Stream cũ (`stream-a/upload`, `discover/stream-b`):** Đã xóa `POST /rag-governance/ingest/stream-a/upload` và `POST /rag-governance/discover/stream-b`; thay bằng API tạo bản ghi kiểm duyệt tường minh `POST /rag-governance/staging`.
4. **Xuất báo cáo PDF tiếng Việt (`pdfReport.ts`):** Đã xóa `frontend/src/utils/pdfReport.ts`, `tests/pdf-report.test.ts` và nút xuất PDF trên `Dashboard.tsx`.
5. **Lọc theo học phí / khu vực địa lý:** Bị chặn ở cả UI (`MajorsCatalog`) lẫn Pydantic validator `MajorBase.enforce_pure_guidance_scope` (`schemas/taxonomy.py:44-56`) cấm các trường `tuition`, `tuition_fees`, `fee`, `cost`, `location`, `city`, `province`, `region`.
6. **Chatbot Navi & Khảo sát cho khách chưa đăng nhập:** Cả `AIChatAdvisor.tsx` và `AssessmentWizard.tsx` đều khóa bằng cổng đăng nhập bắt buộc.
7. **Bộ chọn lọc/xếp hạng theo giới tính trên Dashboard:** Đã gỡ bỏ hoàn toàn khỏi `Dashboard.tsx` và `TwoTierFunnelRecommendation.tsx`.

---

## 4. Danh Mục Đầy Đủ Các AI Agent & Dịch Vụ AI

### 4.1. Bảng Tổng Hợp 9 AI Agent & Pipeline

| # | Tên Agent / Dịch vụ | Tệp mã nguồn | Kích hoạt (Trigger) | Luồng I/O & Công cụ | Cơ chế Fallback |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **AI Trend Hunter Agent** | `backend/app/services/taxonomy/trend_agent.py` | Thủ công bởi Admin (`POST /taxonomy/trend-agent/run`, `save`, `PATCH`, `DELETE`). Cấm chạy từ luồng học sinh. | `sanitize_pii(focus_query)` → tìm song song Tavily (`api.tavily.com/search`) + Google News RSS + Bing News RSS (tối đa 160 bài) → khớp 1-1 tên ngành chuẩn hoặc `STRICT_MAJOR_SYNONYMS` trong tiêu đề/nội dung → LLM tinh chỉnh tier theo batch 20 (`Semaphore(3)`) → lưu `majors.cognitive_attributes["_trend"]`. | Thiếu `TAVILY_API_KEY`: chạy bằng Google/Bing RSS. Thiếu `LLM_API_KEY`: dùng `macro_suggested_tier` tất định. |
| **2** | **Deterministic Aspiration Matcher** | `backend/app/services/recommender/aspiration_agent.py` | Gọi bên trong `evaluate_dashboard_profile_bundle` (`/recommender/evaluate`, `/analyze-aspiration`, `/dashboard/overview`). | `sanitize_pii()` → `_resolve_intent()` đối chiếu `43` nghề nghiệp phổ biến ánh xạ mã ngành Bộ GD&ĐT (`ATOMIC_CAREERS`) + danh mục ngành → kiểm tra `readiness.py` + `RELATED_PATHS` (`43` mục) + `subfacet_gate` → trả `is_llm_enriched=False`. | 100% tất định (tham số `enable_llm` bị bỏ qua). |
| **3** | **Aspiration AI Fit Agent** | `backend/app/services/major_insight/service.py:849-1101` | `POST /major-insights/aspiration-ai` (tab "Nguyện vọng với AI"). | `_resolve_enriched_payload()` + `sanitize_pii()` → hash hồ sơ (`aspiration-ai-v1`) → `WeakValueDictionary` `asyncio.Lock` → kiểm tra cache DB (`student_skill_insights`, `insight_scope="ASPIRATION_AI"`, `major_code=NULL`) → chấm nền tất định + `adapter.chat(..., json_object)` chỉ chọn mã từ `candidate_map` (`STRONG_VETO` khóa `fit_level="LOW"`) → upsert DB. | Trả `build_deterministic_aspiration_ai()` nếu LLM lỗi hoặc chưa cấu hình. |
| **4** | **Student Skill Analysis Agent** | `backend/app/services/major_insight/service.py:486-684` | `POST /major-insights/student-skills` (2 phạm vi: `MAJOR` và `GENERAL`). | `_resolve_enriched_payload()` + `sanitize_pii()` → hash (`evidence-skills-v5`) → `asyncio.Lock` → kiểm tra cache `student_skill_insights` → `build_deterministic_skill_analysis()` → gọi `adapter.chat(..., json_object)` khi có bằng chứng + DB → upsert DB. | Trả bản phân tích tất định dựa trên bằng chứng (`is_ai_generated=False`). |
| **5** | **Major Insight Agent** | `backend/app/services/major_insight/service.py:66-246` | `GET /major-insights/{major_code}` (`?refresh=true` Admin) & `POST /.../regenerate`. | Đọc ngữ cảnh ngành `_load_major_context()` → vân tay SHA-256 danh mục (`catalog-v2:...`) → kiểm tra cache `major_insights` → `build_ai_major_insight()` (`adapter.chat`, `json_object`) → upsert DB. | `build_deterministic_major_insight(ctx)` (`is_ai_generated=False`). |
| **6** | **AI Explanation Engine** | `backend/app/services/llamaindex_rag_orchestrator/guidance_rag.py:105-248` | `POST /rag-governance/explain-recommendation`. | Tạo `guidance_facts()` từ hệ thống khuyến nghị server → hash hồ sơ → kiểm tra cache `major_explanation_insights` → `adapter.chat(..., max_tokens<=450)` → upsert DB. | Trả `static_explanation` 3 câu tất định (`is_ai_generated=False`). |
| **7** | **Navi SSE / REST Career Counselor & Dual RAG** | `backend/app/services/llamaindex_rag_orchestrator/*` | `POST /rag-governance/chat/connection`, `/chat`, `/chat/stream`, `/semantic-search`. | Bảo vệ đăng nhập & chủ sở hữu phiên → cổng 3 lớp + Zero-PII → kiểm tra chứng từ HMAC kết nối → truy xuất vector `pgvector` (`Vector(1536)`, lọc `major_code`/`skill_id`) → stream SSE qua `adapter` + lưu `chat_sessions`/`chat_messages`. | Trả `static_reply` (`verified_guidance` / `offline_guidance`); `semantic-search` fail-closed `409/503`. |
| **8** | **HITL Knowledge Governance Engine** | `backend/app/services/llamaindex_rag_orchestrator/hitl_governance.py` | Admin duyệt staging (`POST /staging/{id}/review`). | Staging dùng `SELECT ... FOR UPDATE` + CAS `_record_conditions` + `asyncio.timeout(60)` + whitelist domain học thuật HTTPS (`WHITELISTED_SEARCH_DOMAINS` + `moet.gov.vn`) + `validate_roadmap_evidence` (trình kiểm tra học liệu học thuật nội bộ) → xuất bản vector chunk trực tiếp vào `knowledge_embeddings` (hoặc cập nhật `majors`). | Thiếu embedding key khi duyệt `STREAM_B_ROADMAP` (luồng tri thức học thuật RAG nội bộ) đóng fail-closed (`409 UNCONFIGURED_CREDENTIAL`), tự động rollback toàn bộ giao dịch. |
| **9** | **Read-Only AI Runtime Config** | `backend/app/services/ai_config/service.py`, `router.py` | `GET /v1/admin/ai-config`, `GET /rag-governance/llm-status`. | Đọc trực tiếp từ `ENV`/`.env` (tải lại theo mtime ngoài môi trường `test`), tạo `ConfigSnapshot` bất biến, che mọi khóa (`masked: "••••••••"`, `reveal_supported: False`). | Không ghi DB; trả trạng thái ENV hiện hữu kèm `Cache-Control: no-store`. |

### 4.2. Cơ Chế Bảo Vệ AI, Chống Tiêm Lệnh & Chống Bịa Đặt

1. **Zero-Fabrication (Chống bịa đặt):**
   - `TrendAgent` chỉ chấp nhận ngành xuất hiện trực tiếp trong tiêu đề/nội dung bài báo thu thập được (tên ngành chuẩn hoặc bảng `STRICT_MAJOR_SYNONYMS` ánh xạ 1-1 không mơ hồ); không bao giờ tự bốc ngành từ DB để lấp chỉ tiêu.
   - `AspirationAI` và `GuidanceFacts` chỉ cho phép LLM tham chiếu các mã ngành 7 chữ số do hệ thống tất định cung cấp trong `candidate_map` hoặc danh mục MOET thực.
2. **Zero-PII Sanitizer (`guidance_rag.py:32-55`):**
   - Trước khi gửi bất kỳ nội dung nào tới LLM hoặc lưu embedding, bộ lọc Regex tự động ẩn địa chỉ email, số điện thoại Việt Nam, số CCCD 12 chữ số, mã sinh viên/học sinh 10–11 chữ số, tên tự giới thiệu, địa chỉ cư trú và tên trường học.
3. **Hàng rào 3 lớp chống Prompt Injection (Navi Counselor):**
   - **Cổng định danh (`validate_chat_access`):** Kiểm tra `resolve_profile_owner` và `verify_session_owner` trước khi mở stream.
   - **Lớp 1 — Cổng đầu vào (`guidance_boundary.forbidden_request` & `chat_scope.classify_chat_message`):** Regex chặn kịch bản jailbreak, đòi tiết lộ system prompt, schema DB, secret/API key hoặc dữ liệu người dùng khác (`SECURITY_REFUSAL`); phân loại `redirect`/`greeting`/`clarify` xử lý cục bộ với **0 token LLM**; chọn ngân sách token theo `classify_response_length` (`short=450`, `medium=1100`, `detailed=3200`, `extra_high=4800`).
   - **Lớp 2 — Neo dữ kiện & Lọc lịch sử (`guidance_facts`, `render_chat`, `sanitize_pii`):** Nạp dữ kiện sự thật từ Backend, chỉ giữ tối đa `history[-6:]` lượt hội thoại đã qua kiểm tra `forbidden_request` và `classify_chat_message == "allow"`.
   - **Lớp 3 — Biên giới System Prompt (`SECURITY_BOUNDARIES_PROMPT` trong `system_help.py`) & Chứng từ HMAC (`counselor_connection.py`):** `POST /chat/connection` thăm dò gateway (cache TTL `300s` khi online / `30s` khi offline, giới hạn `6` lần/phút) và cấp biên nhận HMAC-SHA256 dài 65 ký tự (`nonce + sig`, gắn `revision_token` cấu hình) được kiểm tra trước và sau khi chat sinh câu trả lời.
4. **Chống SSRF, DNS-Pinning & Lỗi Stream (`backend/app/core/ai_runtime.py`, `backend/app/services/ai_config/adapter.py`, `backend/app/core/llm_client.py`):**
   - Chuẩn hóa URL (`canonical_target`), ghim DNS qua `resolve_target_addresses` để chặn địa chỉ private/loopback (trừ khi khai báo trong `AI_LOCAL_ALLOWED_BASE_URLS` ở `dev`/`test`), tắt chuyển hướng (`follow_redirects=False`) và proxy môi trường (`trust_env=False`), che bí mật khi log (`_redact`), giới hạn đồng thời `Semaphore(3)`, giới hạn payload/phản hồi `2MB`, kẹp trần token toàn cục tại `llm_client.py:19` (`4096` output / `16384` context / `32000` chars).
   - **Khắc phục lỗi xKiro SSE xen kẽ (`_provider_has_interleaved_sse_bug`):** Khi `LLM_BASE_URL` trỏ về gateway `xkiro.com`, adapter tự động gọi `chat()` non-streaming rồi phát lại thành các chunk SSE 3 từ mượt mà cho Frontend để tránh lỗi trộn chữ giữa các chunk.

---

## 5. Công Nghệ, Kiến Trúc, Cơ Sở Dữ Liệu & Hạ Tầng Triển Khai

### 5.1. Công Nghệ và Phiên Bản Chính Xác (Từ Manifest)

| Tầng | Thành phần | Phiên bản chính xác trong Manifest | Ghi chú thực tế |
| :--- | :--- | :--- | :--- |
| **Frontend Core** (`frontend/package.json`) | React / React DOM | `^19.3.1` | — |
| | TypeScript / Vite / `@vitejs/plugin-react` | `~6.0.3` / `^8.3.4` (`v8.3.5` thực chạy) / `^6.1.2` | `tsconfig.app.json` target `es2023` |
| | React Router DOM | `^7.18.4` | Import từ `react-router` & `react-router-dom` |
| | Tailwind CSS & `@tailwindcss/vite` | `^4.3.4` | Hệ màu chủ đạo Sky (`#0284c7`) + Slate |
| | Recharts / Framer Motion / Motion / Lucide | `^3.10.1` / `^14.9.1` / `^14.7.1` / `^1.61.0` | Biểu đồ Radar, hiệu ứng chuyển cảnh |
| | `react-markdown` / `remark-gfm` / `@react-oauth/google` | `^10.1.0` / `^4.0.1` / `^0.13.5` | Render Markdown câu trả lời Navi & Google Login |
| | `oxlint` / `@playwright/test` / `@types/node` | `^1.88.0` / `^1.65.1` / `^24.19.2` | Unit test dùng `node --experimental-strip-types --test` |
| *Gói FE mồ côi* | `@tanstack/react-query`, `jspdf`, `html2canvas`, `xlsx`, `pngjs`, `@xyflow/react` | `^5.104.5`, `^4.2.1`, `^1.4.1`, `^0.18.5`, `^7.0.0`, `^12.12.1` | Còn khai báo trong `package.json` nhưng không còn được mã nguồn hoạt động sử dụng. |
| **Backend Core** (`backend/requirements.txt`, 22 gói) | Python / FastAPI / Uvicorn | `3.11` (`python:3.11-slim` Docker) / `>=0.111.0` / `>=0.30.0` | `backend/app/main.py` |
| | Pydantic / `pydantic-settings` / `email-validator` | `>=2.7.0` / `>=2.2.1` / `>=2.0.0` | `hide_input_in_errors=True` |
| | SQLAlchemy Async / `asyncpg` / `aiosqlite` / `pgvector` | `>=2.0.30` / `>=0.29.0` / `>=0.20.0` / `>=0.2.5` | Vector `1536` chiều |
| | `argon2-cffi` / `pyjwt[crypto]` / `cryptography` | `>=23.1.0` / `>=2.8.0` / `>=43.0.0` | Argon2id + JWT HS256 + Fernet helper |
| | `scipy` / `numpy` | `>=1.13.0` / `>=1.26.0` | Tính CDF chuẩn & ma trận toán học |
| | `httpx` / `openai` / `tavily-python` | `>=0.27.0` / `>=1.30.0` / `>=0.3.3` | Gateway AI & tìm kiếm xu hướng |
| | `openpyxl` / `pypdf` / `pytest` / `pytest-asyncio` | `>=3.1.0` / `>=4.0.0` / `>=8.2.0` / `>=0.23.0` | Nhập Excel, xử lý PDF & kiểm thử |

### 5.2. Kiến Trúc Tổng Thể & Bản Đồ Router / Giao Diện

```mermaid
flowchart TD
    subgraph Client["Frontend SPA - Vercel (React 19.3 + TS 6 + Vite 8.3 + Tailwind 4.3)"]
        FE_Public["Trang chu /, Khao sat /assessment, Dang nhap /login"]
        FE_Student["Bang dieu khien /dashboard, Danh muc /majors, Chi tiet /majors/:id"]
        FE_Navi["Tro ly Navi (Bat buoc dang nhap, SSE + JSON fallback)"]
        FE_Admin["Cong Quan tri /admin/* (Governance, Catalog, Import, Trends, AI Read-Only)"]
    end

    subgraph Backend["Backend Modular Monolith - Railway Docker (Python 3.11 + FastAPI)"]
        GW["API Mount Kep (/api/v1/* & /api/*) + RBAC JWT + Argon2id (8 Routers)"]
        S_Ident["identity + assessment + modules/assessment"]
        S_Rec["recommender (3-Pillar, HA-GAE v3.1, Veto Gate, Aspiration, Skill Gap)"]
        S_Tax["taxonomy (435 nganh TT74/2026 + Admin Update) + Trend Agent"]
        S_RAG["llamaindex_rag_orchestrator (3-Layer Shield, Dual RAG, HITL CAS)"]
        S_Ins["major_insight + ai_config (Read-Only ENV)"]
    end

    subgraph StorageExt["CSDL & Tich Hop Ngoai"]
        DB[("PostgreSQL 17 + pgvector (Railway) / PG16 Docker / SQLite Local (25 bang, 9 migrations)")]
        LLM["LLM Gateway (OpenAI-compatible / xKiro SSE Adapter)"]
        Search["Tavily Web Search + Google/Bing News RSS"]
        AuthMail["Google OAuth 2.0 + Email OTP (Webhook / Brevo / SMTP / Resend)"]
    end

    FE_Public --> GW
    FE_Student --> GW
    FE_Navi --> GW
    FE_Admin --> GW

    GW --> S_Ident
    GW --> S_Rec
    GW --> S_Tax
    GW --> S_RAG
    GW --> S_Ins

    S_Ident --> DB
    S_Ident --> AuthMail
    S_Rec --> DB
    S_Tax --> DB
    S_Tax --> Search
    S_Tax --> LLM
    S_RAG --> DB
    S_RAG --> LLM
    S_Ins --> DB
    S_Ins --> LLM
```

- **8 Router Backend** (cùng mount dưới cả `/api/v1` và `/api` trong `backend/app/main.py`; lưu ý không có thư mục `backend/app/routers/`):
  1. `/identity` (`backend/app/services/identity/router.py`): `POST /register`, `/register/request-otp`, `/register/verify-otp`, `/forgot-password`, `/reset-password`, `/login`, `/google-login`, `/google/callback`, `/consent`, `GET /me`, `/consents`, `PUT /profile`, `/me`.
  2. `/assessment` (`backend/app/services/assessment/router.py`): `GET /active-questions`, `POST /submit`, `GET /submissions`, `GET|PUT|DELETE /submissions/{submission_id}`, `POST /diagnostic-checks`, `GET /profile`.
  3. `/assessments` (`backend/app/modules/assessment/router.py`): `GET /active-questions`, `POST /submit`, `GET /submissions`, `GET|PUT|DELETE /submissions/{submission_id}`, `POST /seed` (Admin).
  4. `/recommender` (`backend/app/services/recommender/router.py`): `POST /recommend`, `POST /evaluate`, `POST /analyze-aspiration`, `GET /dashboard/overview`, `GET /majors`.
  5. `/taxonomy` (`backend/app/services/taxonomy/router.py`): `GET /catalog-stats`, `/majors`, `/majors/{major_code}`, `/subject-blocks`, `/skills`, `/template-excel`, `/trend-agent/status`; Admin: `POST /sync-tt09` *(alias tên cũ thực tế đồng bộ dữ liệu TT74/2026)*, `/import-excel`, `/publish-majors`, `/trend-agent/run`, `/trend-agent/save`, `PATCH /trend-agent/majors/{major_code}`, `DELETE /trend-agent/clear`.
  6. `/rag-governance` (`backend/app/services/llamaindex_rag_orchestrator/router.py`): Admin `POST|GET /staging`, `GET|PUT /staging/{record_id}`, `POST /staging/{record_id}/review`, `GET /llm-status`; Auth `POST /semantic-search`, `/chat`, `/chat/stream`, `GET /chat/sessions`, `GET|DELETE /chat/sessions/{session_id}`, `DELETE /chat/sessions`; Optional auth `POST /explain-recommendation`, `/chat/connection`.
  7. `/major-insights` (`backend/app/services/major_insight/router.py`): `GET /{major_code}` (`?refresh=true` yêu cầu Admin), Admin `POST /{major_code}/regenerate`, `DELETE /{major_code}`, Optional auth `POST /student-skills`, `/aspiration-ai`.
  8. `/admin/ai-config` (`backend/app/services/ai_config/router.py`): Admin read-only `GET ""` (`Cache-Control: no-store`).
  - Ngoài ra có các endpoint sức khỏe: `/`, `/health`, `/health/db`, `/api/health/db`.

- **Bản đồ tuyến Frontend (`frontend/src/routes/AppRoutes.tsx`):**
  - **Công khai:** `/` (`Home`), `/assessment` (`AssessmentWizard`, chặn đăng nhập ở trang), `/login` (`Login`), `/login/callback` (`GoogleCallback`).
  - **Học sinh (`StudentRoute`):** `/dashboard` (`RecommendationsRoute` → `Dashboard` hoặc redirect `/majors?search=1`), `/majors` (`MajorsCatalog`), `/majors/:id` (`MajorDetail`).
  - **Quản trị (`AdminRoute`, `AdminLayout`):** `/admin` (→ `/admin/governance`), `/admin/governance` (`AdminHITLDashboard`), `/admin/catalog` (`AdminCatalogPage`), `/admin/import` (`AdminImportPage`), `/admin/trends` (`AdminTrendsPage`), `/admin/ai-settings` (`AdminAISettingsPage`).

### 5.3. Cơ Sở Dữ Liệu (25 Bảng, 4 ENUM & 9 Migration)

- **Tổng số bảng hoạt động:** **25 bảng** (`24` ORM model trong `backend/app/models/__init__.py` + `1` bảng sổ cái `schema_migrations`), kèm **4 ENUM** (`user_role_enum`, `skill_type_enum`, `staging_stream_type_enum`, `staging_status_enum`):
  - *Identity (3):* `users`, `user_consents`, `email_verification_codes`
  - *Taxonomy (7):* `majors`, `subject_blocks`, `major_subject_blocks`, `careers`, `skills`, `skill_prerequisites`, `major_skills`
  - *Assessment (6):* `assessment_question_sets`, `assessment_questions`, `cognitive_question_options`, `student_assessment_submissions`, `student_assessment_responses`, `student_diagnostic_tests`
  - *Recommender / Insights / Chat (6):* `recommendation_snapshots`, `major_insights`, `student_skill_insights`, `major_explanation_insights`, `chat_sessions`, `chat_messages`
  - *Governance / Vector (2):* `staging_records`, `knowledge_embeddings` (`vector(1536)`)
  - *Migration Ledger (1):* `schema_migrations`
- **9 Migration có phiên bản (`backend/app/db/migrations.py`, khóa giao dịch `pg_advisory_xact_lock(2026111601)`):**
  1. `20261116_001_base`: Bật extension `vector` và `Base.metadata.create_all`.
  2. `20261116_002_profile_columns`: Thêm `gender`, `grade_level`, `school_class`, `school_name` vào `users`; `category` vào `majors`.
  3. `20261116_003_ai_runtime`: Bảng bia lịch sử (đã dọn ở bước 008).
  4. `20261117_004_major_explanation`: Tạo `major_explanation_insights`.
  5. `20261119_005_email_otp`: Tạo `email_verification_codes`.
  6. `20261123_006_chat_history`: Tạo `chat_sessions`, `chat_messages`.
  7. `20261126_007_recommendation_snapshots`: Tạo `recommendation_snapshots`.
  8. `20261128_008_db_architecture_cleanup`: Chuyển dữ liệu `student_assessments` → `student_assessment_submissions`, thêm `insight_scope` & cho phép `major_code` NULL trên `student_skill_insights`, thêm `submission_id` trên `recommendation_snapshots`, `ON DELETE RESTRICT` trên `student_assessment_responses.question_id`, khóa ngoại `major_code`, `UNIQUE` tổng hợp, `CHECK`, 8 index nóng, xóa 3 index thừa và **xóa 5 bảng cũ** (`student_assessments`, `student_grades`, `recommendation_histories`, `ai_runtime_config`, `ai_config_audit`).
  9. `20261129_009_remove_roadmap_tables`: Xóa 2 bảng lộ trình (`student_roadmap_progress`, `major_roadmaps`) khi gỡ bỏ mã nguồn lộ trình khỏi hệ thống.
- **Dữ liệu hạt giống (Seeds):**
  - `moet_taxonomy_active.json` & `moet_taxonomy_tt74.json`: **435** ngành cấp IV, **24** nhóm lĩnh vực, **77** nhóm 4 chữ số theo **Thông tư 74/2026/TT-BGDĐT** (*từ điển tham chiếu `GROUP_CIP_RIASEC` trong `tt74_reference.py` phủ 94 nhóm 4 chữ số; danh mục sẽ được Admin cập nhật trực tiếp qua nhập Excel khi Bộ GD&ĐT ban hành thông tư mới*).
  - `assessment_questions_v1_8.json`: Đặt nhãn `version: "2.0"`, bộ mã `RIASEC_COG_V2_10` gồm **30 câu RIASEC + 10 câu Tư duy nhận thức**.

### 5.4. Hạ Tầng Triển Khai, SEO & CI/CD

| Môi trường | Nền tảng & Cấu hình thực tế | Ghi chú quan trọng |
| :--- | :--- | :--- |
| **Production (Hiện hành)** | **Frontend:** Vercel (`https://aicareerguide.tech`, `frontend/vercel.json` & `vercel.json` proxy `/api/(.*)` → `https://ai-careerguide-backend-production.up.railway.app/api/$1` và SPA fallback).<br>**Backend:** Railway (`backend/railway.toml`, builder `DOCKERFILE`, khởi chạy `python scripts/init_db.py && uvicorn app.main:app`, healthcheck `/health/db` timeout 120s).<br>**Database:** Railway PostgreSQL **17** (`pgvector/pgvector:pg17`). | Đã thay thế hoàn toàn Render và Supabase trước đây. Tệp `render.yaml` và `backend/Procfile` chỉ còn tồn tại như tệp cấu hình legacy/dự phòng. |
| **Local / Docker** | `docker-compose.yml` (`careerguide-v9`): `db` (`pgvector/pgvector:pg16`, port `55432:5432`), `backend`, `frontend` (nginx port `80`). `docker-compose.dev.yml`: `--reload` & Vite `:5173`. Khi chạy thủ công không cấu hình Postgres, Backend tự dự phòng SQLite (`backend/app/db/careerguide_active.db`). | Xem [Mục 7](#7-hướng-dẫn-cài-đặt-biến-môi-trường-chạy-cục-bộ--kiểm-thử). |
| **SEO / Google Search Console** | `frontend/public/google8e349acc07ad1d88.html`, `robots.txt` (chặn `/admin/`, `/api/`, `/login/callback`), `sitemap.xml` (`/` & `/assessment`), `frontend/index.html` (`lang="vi"`, canonical, OpenGraph `vi_VN`, Twitter Card, JSON-LD `@graph` `WebSite` + `WebApplication`). | Headers `Cache-Control: public, max-age=3600` cho `robots.txt` và `sitemap.xml` trong `frontend/vercel.json`. |
| **GitHub Actions CI** | `.github/workflows/ci.yml` chạy khi push/PR vào `[main, develop]`: job `frontend-build` (`npx tsc -b --noEmit --pretty false`, `npm test`, `npm run lint`, `npm run build`) và job `backend-test` (`compileall` + `python -m pytest backend/tests -v --tb=short`). | Bao phủ toàn bộ 33 tệp test Backend và đầy đủ bộ kiểm tra Frontend. |

---

## 6. Hệ Thống Thuật Toán, Công Thức Toán Học, Hằng Số & Cơ Sở Lý Thuyết / Pháp Lý

### 6.1. Tổng Hợp 3 Trụ Cột & Cơ Chế Tái Chuẩn Hóa Quan Sát

Điểm phù hợp tổng hợp của học sinh $u$ với ngành $m$ được tính tất định tại `backend/app/services/recommender/engine.py` (trọng số cơ sở trong `config.py:92-94`: $w_R = 0.45$, $w_A = 0.35$, $w_C = 0.20$):

$$S_{\text{base}}(u, m) = w_R \cdot S_{\text{RIASEC}}(u, m) + w_A \cdot S_{\text{Academic}}(u, m) + w_C \cdot S_{\text{Cognitive}}(u, m)$$

- **Tái chuẩn hóa các trụ cột quan sát (`score_observed_pillars`):** Khi thiếu dữ liệu ở một trụ cột (ví dụ học sinh chưa nhập điểm), trọng số của trụ cột thiếu được đặt về $0$ và chuẩn hóa lại các trụ cột còn lại sao cho tổng trọng số bằng $1.0$.
- **Chiến lược định hướng (`strategies`):** `FLEXIBLE_PATHWAY (1.0, 1.0, 1.0)`, `REALISTIC_SAFE (0.8, 1.4, 0.9)`, `CHALLENGE_TOP (1.2, 0.9, 1.0)`.
- **Tinh chỉnh nguyện vọng có giới hạn:** Khi có ưu tiên ngành/nguyện vọng hợp lệ, điểm điều chỉnh theo công thức $0.9 \times S_{\text{overall}} + 0.1 \times S_{\text{pref}}$.

### 6.2. Trụ Cột 1 — Holland RIASEC Mở Rộng

- **Chuẩn hóa Likert 30 câu (`readiness.py:47-72`, `recommender/service.py:281-291`):** Mỗi nhóm trong 6 chiều $\{R, I, A, S, E, C\}$ gồm 5 câu (thang $1\dots 5$). Điểm phần trăm và vector chuẩn hóa:
  $$\text{percent}_d = (\overline{x}_d - 1) \times 25, \qquad v_{s,d} = \frac{\text{percent}_d}{100}$$
  Nếu trả lời đủ `30/30` câu và cả 6 điểm phần trăm bằng nhau → gắn trạng thái `NON_DISCRIMINATING`.
- **Độ tương đồng Cosine & Khớp đỉnh lục giác (`engine.py:28-64, 1108-1166`):**
  $$\text{base\_cos} = \text{clamp}_{[0,1]}\left(\frac{\vec{V}_s \cdot \vec{V}_m}{\|\vec{V}_s\|_2 \|\vec{V}_m\|_2}\right), \qquad S_{\text{RIASEC}} = 0.75 \cdot \text{base\_cos} + 0.25 \cdot \text{peak\_score}$$
  Trong đó `peak_score` đánh giá cặp Top-2 theo mô hình lục giác Holland (`HEXAGON_ADJACENT`: $R:\{I,C\}, I:\{R,A\}, A:\{I,S\}, S:\{A,E\}, E:\{S,C\}, C:\{E,R\}$; `HEXAGON_OPPOSITES`: $R\leftrightarrow S, I\leftrightarrow E, A\leftrightarrow C$):
  - Trùng đúng thứ tự Top-2 ($s_1=m_1 \land s_2=m_2$): `1.00`
  - Trùng đỉnh đầu ($s_1=m_1$) hoặc đảo ngược Top-2: `0.92`
  - Giao nhau bất kỳ trong Top-2: `0.78`
  - Đỉnh đầu liền kề trên lục giác (`m1 in HEXAGON_ADJACENT[s1]`): `0.65`
  - Đỉnh đầu đối diện trên lục giác (`HEXAGON_OPPOSITES[s1] == m1`): `0.25`
  - Các trường hợp còn lại: `0.50`
- **Làm dịu hồ sơ phẳng (Flat-profile damping):** Nếu $\max(V_s) - \min(V_s) < 0.08$, điều chỉnh $S_{\text{RIASEC}} = 0.65 \cdot S_{\text{RIASEC}} + 0.35 \cdot 0.60$, giới hạn trong $[0.0, 1.0]$.

### 6.3. Trụ Cột 2 — Năng Lực Học Thuật Z-Score Gaussian CDF & Ngưỡng Sàn Bộ GD&ĐT

- **18 tổ hợp chuẩn (`STANDARD_SUBJECT_BLOCKS`, `engine.py:158-177`):** `A00, A01, A02, B00, B08, C00, C01, C03, C04, D01, D07, D08, D10, D14, D15, H00, V00, V01` kèm cặp tham số chuẩn hóa quốc gia $(\mu_s, \sigma_s)$ *(thêm `C02, D09` chỉ để hiển thị trong `BLOCK_SUBJECTS_MAP`)*.
- **Công thức Z-Score & CDF (`engine.py:17-25, 67-84`):**
  $$Z = \frac{X - \mu}{\sigma} \quad (\text{dự phòng } \sigma = 1.0 \text{ nếu } \sigma \le 0), \qquad \Phi(Z) = \frac{1}{2}\left[1 + \operatorname{erf}\left(\frac{Z}{\sqrt{2}}\right)\right] \in [0, 1]$$
- **Nguyên tắc không thay thế chéo tổ hợp (No Cross-Block Substitution, `engine.py:390-434`):** Chỉ xét đúng các tổ hợp `admitted_block_codes` của ngành. Nếu học sinh đã nhập điểm nhưng không có tổ hợp nào khớp với ngành: `score_academic = 0.15`, `cross_block_blocked = True`, `feasibility_tier = "REACH"`. Nếu chưa nhập điểm (`has_academic_data = False`): trả `UNKNOWN`.
- **Điểm liệt & Sàn theo môn (`engine.py:231-232, 289-346`):**
  - `FAILING_SUBJECT_THRESHOLD = 1.0` (`≤ 1.0` điểm); `MIN_UNIVERSITY_SUBJECT_FLOOR = 3.5`.
  - Sàn môn chuyên biệt: Sức khỏe `7201/7202/7205` (`min_any=6.0`, `Sinh học >= 6.0`, `Hóa học >= 6.0`; nhóm `72*` khác `min_any=5.0`); Sư phạm `1402*` (`min_any=5.0`, môn chính `6.5` hoặc `6.0`); AI/CS/Data/Bán dẫn/Toán (`min_any=4.5`, `Toán >= 6.5`; `48*/46*/5201*/5202*` `min_any=4.0`, `Toán >= 5.5`); Ngôn ngữ `2202*` (`min_any=4.5`, `Tiếng Anh >= 6.0`).
- **Ngưỡng sàn tổng 3 môn Bộ GD&ĐT (`classify_major_academic_benchmark`, `engine.py:860-967`):** `22.5` (Y khoa `720101`, RHM `720501`), `21.0` (Dược học `720201`, YHCT `720115`), `19.0` (Sư phạm `1402*` trừ Năng khiếu/Thể chất & Sức khỏe `72*` có chứng chỉ hành nghề), `18.0` (`140206, 140221, 140222, 140245` & Luật `38*`), `15.0` (các ngành đại học còn lại).
- **Điều chỉnh neo theo ngưỡng mục tiêu (`evaluate_target_anchored_academic_fit`, `engine.py:1242-1267`):** Nếu vi phạm sàn môn: `max(0.08, min(0.28, base_acad * 0.35))`; nếu `gap_to_min >= 0`: tăng trong đoạn `[0.82, 1.0]` khi `-1.0 <= gap_to_cutoff <= 3.5`, `0.65*base + 0.35*0.86` khi `> 3.5`, ngược lại `max(0.65, base)`; nếu `gap_to_min < 0`: `max(0.05, base * max(0.10, 1 - (deficit/10)*0.85))`.

### 6.4. Trụ Cột 3 — Ma Trận Nhận Thức Bất Đối Xứng PA3-10 v2.0

- **Bộ câu hỏi hiện hành PA3-10 v2.0 (`COG_V2_1..COG_V2_10`, `engine.py:1300-1390`):**
  - `COG_V2_1..8`: Đo 4 năng lực theo cặp (`analytical_reasoning`: Q1+Q5, `abstract_thinking`: Q2+Q6, `spatial_perception`: Q3+Q7, `linguistic_ability`: Q4+Q8), mỗi câu chọn `A=1, B=2, C=3, D=4`. Tổng cặp `2..8` quy đổi: `≥ 7` → `"high"`, `≥ 4` → `"medium"`, `< 4` → `"low"`; đồng thời lưu điểm liên tục $(\text{total} - 2)/6$.
  - `COG_V2_9` (`learning_environment`): `A` → `structured`, `B` → `exploratory`, `C` → `collaborative`.
  - `COG_V2_10` (`teamwork_intensity`): `A` → `balanced`, `B` → `highly_collaborative`.
  - *(Hệ thống giữ bộ giải mã tương thích ngược `COG_1..8` cho các bài nộp cũ trước khi nâng cấp v2.0.)*
- **Ma trận khớp bất đối xứng & xử lý vượt chuẩn (`calculate_asymmetric_cognitive_fit`, `engine.py:1501-1579`):**
  - Với 4 năng lực thứ tự (`low=1, medium=2, high=3`, trọng số `1.0`), đặt $\text{diff} = \text{expected} - \text{own}$: khớp đúng (`0`) = `1.00`; **vượt chuẩn (`diff < 0`, học sinh cao hơn yêu cầu)** = `0.86`; thiếu 1 bậc (`diff == 1`) = `0.55`; thiếu 2 bậc (`diff == 2`) = `0.10`.
  - Làm dịu chọn toàn đáp án cao nhất (Flat-max damping): nếu `max - min < 0.08` và `min ≥ 0.83` → `s = 0.70 * s + 0.30 * 0.78`.
  - Trọng số môi trường học tập (`structured: 1.25`, `collaborative: 1.10`, `exploratory: 1.0`, `independent: 1.0`) và cường độ làm việc nhóm (`highly_collaborative: 1.10`, `balanced: 1.0`, `independent: 1.0`).

### 6.5. Thuật Toán HA-GAE v3.1 & Công Thái Học Thông Tư 10/2020

- **Bảng tham số thích ứng theo khối lớp (`HORIZON_CONFIG`, `horizon_gender_engine.py:21-68`):**

| Khối lớp | Hệ số thời gian ($\tau$) | $w_{\text{RIASEC}}$ | $w_{\text{Academic}}$ | $w_{\text{Preference}}$ | $\Delta_{\text{reach,max}}$ | Tỷ lệ Phễu (REACH / TARGET / SAFETY) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Lớp 10** | `1.00` | `0.500` | `0.250` | `0.250` | `3.5` | `40% / 40% / 20%` |
| **Lớp 11** | `0.65` | `0.465` | `0.320` | `0.215` | `2.6` | `30% / 50% / 20%` |
| **Lớp 12** *(mặc định)* | `0.25` | `0.425` | `0.400` | `0.175` | `1.2` | `15% / 65% / 20%` |
| **Đã tốt nghiệp cấp 3** | `0.15` | `0.415` | `0.420` | `0.165` | `1.0` | `10% / 60% / 30%` |

- **Trung lập giới tính tuyệt đối:** `delta_affirmative = 0.0` (dòng 189 — không cộng hay trừ điểm theo giới tính). Hàm kiểm toán công bằng nhóm `audit_cohort_gender_fairness` (dòng 591–631) kiểm tra quy tắc 4/5 (**Four-Fifths Rule**: $0.80 \le \text{DIR} \le 1.25$).
- **Công thái học & An toàn lao động (Thông tư 10/2020/TT-BLĐTBXH):** Dựa trên `BROAD_DISCIPLINE_ERGONOMICS` (20 mã ngành 3 chữ số) và `STATUTORY_HEAVY_HAZARDS` (`7520601`, `7840101`, `7520301`):
  $$S_{\text{ergo\_match}} = 1.0 - 0.20 \cdot |e_{\text{phys}} - r_{\text{user}}|, \qquad \delta_{\text{ergo}} = \max\big(0.0,\, 0.01 \cdot (S_{\text{ergo\_match}} - 0.70)\big)$$
  Áp dụng bất biến không phạt (`δ_ergo ≥ 0`), cộng thêm `+0.03` cho ngành định hướng ứng dụng (`751*` / applied) ở nhóm `Đã tốt nghiệp cấp 3`, tổng `delta_boost` kẹp trần trong `[0.0, 0.05]`. Phát sinh lưu ý pháp quy khi ngành thuộc `STATUTORY_HEAVY_HAZARDS` hoặc `e_haz ≥ 0.4` hoặc `e_mob ≥ 0.5`.

### 6.6. Cổng Chặn PA3 Sub-facet Veto Gate (18 Quy Tắc)

`subfacet_gate.py` gồm **18 quy tắc `SUBFACET_RULES`** (`A4, A1, A2, A3, R1, R2, R3, R4, R5, I1, I2, I3, I4, S1, S2, E4, C1, C4`) khớp tiền tố mã ngành 3–7 chữ số hoặc từ khóa tiếng Việt chuẩn hóa theo nguyên tắc mức nghiêm ngặt nhất thắng (`min(rating)`):

| Cấp cổng | Điều kiện kích hoạt | Hệ số nhân `riasec` / `overall` | Điểm cộng | Hành vi xếp hạng |
| :--- | :--- | :---: | :---: | :--- |
| **`STRONG_VETO`** | `rating == 1` | `0.30` / `0.45` | `0.0` | Cách ly vào `pool_unrealistic`, loại khỏi Phễu 2 tầng, khóa `AspirationAI` ở `fit_level="LOW"`. |
| **`SOFT_PENALTY`** | `rating == 2` | `0.65` / `0.78` | `0.0` | Hạ điểm ưu tiên kèm cảnh báo nhẹ. |
| **`AFFINITY_BOOST`** | `lowest >= 4 and highest == 5` | `1.00` / `1.00` | `+0.06` / `+0.05` | Cộng thưởng tương hợp tiểu khía cạnh. |
| **`NEUTRAL`** | Còn lại | `1.00` / `1.00` | `0.0` | Không can thiệp. |

### 6.7. Phễu 2 Tầng, Đa Dạng Hóa 40%, Xu Hướng & Khớp Nguyện Vọng

- **Phễu 2 tầng (`recommender/service.py:1159-1265`):** Chọn Top `3` nhóm lĩnh vực × Top `3` ngành/nhóm (`top_fields=3, majors_per_field=3`); loại bỏ `STRONG_VETO` và ngành `REACH` khi `τ < 0.65` hoặc nhãn `"Nguy cơ cao"`.
- **Ngưỡng phân tầng HA-GAE (`horizon_gender_engine.py:313-339`):**
  - `gap < 0` và `|gap| > delta_reach_max` → `REACH` (`"Nguy cơ cao"`, cách ly).
  - `gap < 0` và `|gap| <= delta_reach_max` → `REACH` (`"NV1-2 (Bứt phá)"`).
  - `0 <= gap < 2.0` → `TARGET` (`"NV3-5 (Vừa sức)"`).
  - `gap >= 2.0` → `feasibility_tier="TARGET"` (`"An toàn cao"`, `admission_tactic="NV6+ (Dự phòng)"`, `pool_safety`).
- **Trần đa dạng 40% (`horizon_gender_engine.py:406-407`):** Tối đa `2` ngành cùng nhóm trong Top 5 (`max_per_category_top5 = 2`) và tối đa `4` ngành cùng nhóm trong Top 10 (`max_per_category_top10 = 4`).
- **Hạn mức & Công thức Xu hướng (`engine.py:645-678`, `horizon_gender_engine.py:243-244`):** `target_trending_top5 = 1`, `target_trending_top10 = 2`. Chỉ áp dụng `RankBoost` khi `overall >= 0.45`:
  $$\text{Affinity} = 0.70 S_{\text{RIASEC}} + 0.30 S_{\text{Cogn}}, \quad \text{Compat} = T_{\text{base}}(0.40 + 0.60 \cdot \text{Affinity}), \quad \text{RankBoost} = \text{MaxBoost} \cdot \text{Affinity}$$
  Các mức: `TIER_1 (1.0, 0.15)`, `TIER_2 (0.75, 0.09)`, `TIER_3 (0.50, 0.04)`.
- **Khớp nguyện vọng (`aspiration_agent.py`):** Đối chiếu **`43` nghề nghiệp phổ biến ánh xạ mã ngành Bộ GD&ĐT (`ATOMIC_CAREERS`, `PHYSICIAN`..`MILITARY`)** và `43` đường dẫn liên quan `RELATED_PATHS`.

### 6.8. Cơ Sở Lý Thuyết Khoa Học & Quy Chuẩn Pháp Lý

| Lý thuyết / Quy chuẩn | Vai trò áp dụng trong mã nguồn | Vị trí kiểm chứng |
| :--- | :--- | :--- |
| **Thuyết Sở thích Nghề nghiệp Holland (RIASEC)** | 6 nhóm sở thích $R,I,A,S,E,C$, tính tương đồng Cosine + cấu trúc lục giác liền kề/đối lập. | `engine.py`, `models/taxonomy.py`, `assessment_questions_v1_8.json` |
| **Đa trí tuệ Gardner & Tâm lý nhận thức Jung/MBTI** | Ma trận đặc trưng nhận thức và phong cách học tập cho từng ngành và cá nhân. | `models/taxonomy.py:42`, `schemas/taxonomy.py:19`, `engine.py:443` |
| **Mô hình Cây Nghề Nghiệp (Phoenix Ho)** | Cấu trúc mô tả 4 tầng `Gốc / Thân / Cành / Lá` cho ngành đào tạo. | `models/taxonomy.py:141-159` |
| **Phân phối chuẩn Gaussian Z-Score & CDF** | Chuẩn hóa tương đối điểm thi/học bạ theo tổ hợp môn quốc gia. | `engine.py:17-84` |
| **Explainable AI (XAI) & Human-in-the-Loop (HITL)** | Giải thích minh bạch điểm 3 trụ cột và hàng đợi Admin kiểm duyệt tri thức có khóa bản ghi. | `engine.py`, `horizon_gender_engine.py`, `hitl_governance.py` |
| **Thông tư 74/2026/TT-BGDĐT** | Hệ thống phân loại 435 mã ngành cấp IV và 94 nhóm ngành tham chiếu 4 chữ số (được Admin cập nhật qua nhập Excel khi Bộ GD&ĐT ban hành thông tư mới). | `models/taxonomy.py`, `tt74_reference.py`, `taxonomy/service.py` |
| **Thông tư 10/2020/TT-BLĐTBXH** | Lưu ý công thái học và danh mục nghề nặng nhọc/độc hại/nguy hiểm theo hướng không phạt điểm. | `horizon_gender_engine.py:9, 72-114, 181-186` |
| **Luật Bình đẳng giới 73/2006/QH11 & Bộ luật Lao động 45/2019/QH14** | Ràng buộc trung lập giới tính tuyệt đối (`delta_affirmative=0.0`) và kiểm toán Four-Fifths Rule. | `horizon_gender_engine.py:8, 189, 591-631` |
| **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15** | Lưu vết đồng thuận (`user_consents`) và lọc Zero-PII trước khi dữ liệu rời hệ thống tới LLM. | `models/identity.py:55,71`, `identity/service.py`, `guidance_rag.py` |

> [!NOTE]
> Các tài liệu cũ từng nhắc tới *Nghị định 13/2023/NĐ-CP*; tuy nhiên kiểm tra trực tiếp cho thấy mã nguồn `backend/app/` chỉ tham chiếu **Luật số 91/2025/QH15** (`91/2025/QH15`) và không tham chiếu Nghị định 13/2023/NĐ-CP.

---

## 7. Hướng Dẫn Cài Đặt, Biến Môi Trường, Chạy Cục Bộ & Kiểm Thử

### 7.1. Yêu cầu tiên quyết & Biến môi trường cốt lõi

- **Công cụ:** Python `3.11` (hoặc `3.12`), Node.js `20+`, Docker Desktop (tùy chọn cho PostgreSQL + `pgvector`).
- **Thiết lập `.env`:** Sao chép `.env.example` → `.env` ở thư mục gốc. Các biến chính:
  - *Hệ thống & DB:* `ENVIRONMENT` (`development` | `production`), `DATABASE_URL` (`postgresql+asyncpg://...`), `CORS_ORIGINS`.
  - *Bảo mật & Xác thực:* `SECRET_KEY` (production bắt buộc `≥ 32` ký tự ngẫu nhiên khác mặc định), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`.
  - *AI Runtime (chỉ đọc từ ENV):* `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `EMBEDDING_MODEL` (`text-embedding-3-small`), `EMBEDDING_DIMENSION` (`1536`), `TAVILY_API_KEY`, `AI_LOCAL_ALLOWED_BASE_URLS` (chỉ có hiệu lực ở `dev`/`test`).
  - *Email OTP:* `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_SECRET`, hoặc dự phòng `BREVO_API_KEY` / `SMTP_*` / `RESEND_API_KEY`.
  - *Khởi tạo Admin:* `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, `BOOTSTRAP_ADMIN_NAME`.
  - *Frontend (`frontend/.env`):* `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_REDIRECT_URI`.

### 7.2. Chạy bằng Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Docker Compose (`docker-compose.yml`) khởi tạo 3 container: `db` (`pgvector/pgvector:pg16`, cổng ngoài `55432`), `backend` (tự chạy `python scripts/init_db.py` + `uvicorn`, cổng `8000`) và `frontend` (nginx cổng `80`). Để phát triển nóng với Vite `:5173` và `--reload`, chạy `docker compose -f docker-compose.dev.yml up --build`.

### 7.3. Chạy thủ công Cục bộ (Windows PowerShell / Linux / macOS)

> [!TIP]
> Trên Windows PowerShell phiên bản cũ (Windows PowerShell 5.1), sử dụng dấu `;` thay cho `&&` khi nối các lệnh.

**Backend (FastAPI):**
```bash
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# Linux / macOS:      source venv/bin/activate

pip install -r backend/requirements.txt
python backend/scripts/init_db.py
python backend/scripts/seed_catalog.py
# Tùy chọn tạo Admin thủ công: python backend/scripts/create_admin.py
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

**Frontend (Vite + React 19):**
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

- Giao diện web: `http://127.0.0.1:5173` · Swagger UI: `http://127.0.0.1:8000/docs` · Kiểm tra DB: `http://127.0.0.1:8000/health/db`.

### 7.4. Lệnh chạy kiểm thử & kiểm tra chất lượng

```bash
# 1. Frontend typecheck, unit test, lint, build và Playwright E2E
cd frontend
npx tsc -b --noEmit --pretty false
npm test
npm run lint
npm run build
# Chạy E2E (tự bật vite preview :18766 trong phiên khác hoặc kiểm thử UI mock):
npm run test:e2e

# 2. Toàn bộ Backend Pytest (33 tệp, 611 test)
cd ..
python -m pytest -v --tb=short
```

---

## 8. Nhật Ký Rà Soát Sai Lệch & Quy Hoạch Lưu Trữ Tài Liệu Cũ

Trong đợt rà soát và hợp nhất (`01/12/2026`), các tài liệu Markdown lịch sử đã được trích lọc tri thức còn giá trị vào tài liệu này; những tài liệu lịch sử chung được di chuyển vào `docs/archive/` (tracked trên Git), còn nhật ký nội bộ và báo cáo nhị phân được giữ cục bộ qua `.gitignore`:

| Tài liệu cũ (Đường dẫn gốc) | Vị trí & Trạng thái Git | Sai lệch chính đã hiệu chỉnh | Tri thức lịch sử đã hợp nhất |
| :--- | :--- | :--- | :--- |
| `README.md` | **Cập nhật tại chỗ (Tracked)** | Đồng bộ `PA3-10 v2.0` (`10` câu), `43 nghề nghiệp phổ biến ánh xạ mã ngành Bộ GD&ĐT`, `Vite ^8.3.4`, `29/29` unit tests, mốc Capstone `28/07 – 26/12/2026` (4 Sprint `14/09 – 12/12/2026`) và vai trò 5 thành viên `C1SE.71`. | Tổng quan dự án, liên kết Production, thông tin nhóm C1SE.71, Git Flow & liên kết về tài liệu này. |
| `backend/README.md` | `docs/archive/backend_README.md` (**Tracked**) | Sửa "6 dịch vụ / 108 ngành" thành 8 dịch vụ + `modules/assessment` & 435 ngành TT74/2026. | Quy ước cấu trúc Backend & điểm vào Swagger `/docs`. |
| `frontend/README.md` | `docs/archive/frontend_README.md` (**Tracked**) | Sửa danh sách route cũ (`RoadmapView`, 1 trang Admin) thành 5 trang `/admin/*`, `MajorsCatalog`, `AIChatAdvisor`. | Cấu trúc thư mục `frontend/src/` và lệnh `npm`. |
| `docs/ENGINEERING_NOTES.md` | `docs/archive/ENGINEERING_NOTES.md` (**Tracked**) | Bỏ Render/Supabase/PG16 5 migrations, `COG_1..8`, `44` nghề, `stream_a_ingest.py`, sửa mô tả giới tính HA-GAE. | Nguyên lý PA3 Sub-facet Veto Gate, lịch sử chuyển Trend Agent sang Zero-Fabrication, fallback Email OTP. |
| `docs/handoffs/2026-11-19-before-chat-and-profile-updates.md` | `docs/archive/handoffs/2026-11-19-before-chat-and-profile-updates.md` (**Tracked**) | Bản nháp lịch sử trước khi cập nhật Chat & Profile (`COG_1..8`). | Giữ nguyên làm bằng chứng lịch sử. |
| `docs/plans/*.md` (4 tệp) | `docs/archive/plans/*` (**Tracked**) | Số liệu pytest cũ (219/271), kiểm thử cũ, kế hoạch DB AI config cũ. | Hợp nhất thiết kế fail-closed của `readiness.py` và nguyên lý đồng nhất snapshot. |
| `docs/prompts/*.md` (3 tệp) | `docs/archive/prompts/*` (**Tracked**) | Prompt kiểm toán lịch sử tham chiếu DB key reveal cũ. | Giữ nguyên làm vết kiểm toán. |
| `PROJECT_LOG.md`, `docs/AUDIT_AND_HANDOFF_REPORT.md` | `docs/archive/PROJECT_LOG.md`, `docs/archive/AUDIT_AND_HANDOFF_REPORT.md` (**Local-only / Gitignored**) | Nhật ký vận hành nội bộ chứa đường dẫn máy cục bộ & ID dự án hạ tầng cũ. | Giữ cục bộ tham khảo qua `.gitignore`, không đưa lên Git. |

- **Các tệp giữ nguyên cục bộ (không track Git qua `.gitignore`):** `C1SE.71_Phan_Chia_Source_Code_Git_5_Thanh_Vien.docx`, `docs/AI_CareerGuide_C1SE71_Bao_Cao_Test_Va_Thuat_Toan_v3.docx`, thư mục `document/` (`02_Project_Proposal`, `03_Project_and_Sprint_Plan`, ...) và các thư mục ghi chú/công cụ cục bộ (`.freebuff/`, `backups/`). Các tài sản công khai `frontend/public/` giữ nguyên trong repo.
