# AI CareerGuide — Hệ Thống Hướng Nghiệp & Đề Xuất Ngành Học XAI

> **Capstone Project 1 (`CMU-SE 450` – Nhóm `C1SE.71`)** · International School, Duy Tan University (28/07/2026 – 26/12/2026 · Triển khai 4 Sprint: 14/09/2026 – 12/12/2026)  
> Nền tảng tư vấn hướng nghiệp thuần túy giải thích được (**Explainable AI – XAI**) dành cho học sinh THPT Việt Nam, kết hợp mô hình toán học tất định **3 Trụ cột + HA-GAE v3.1**, danh mục **435 ngành đào tạo cấp IV** (**24 nhóm lĩnh vực**) theo **Thông tư 74/2026/TT-BGDĐT** (được Quản trị viên cập nhật qua nhập Excel khi Bộ GD&ĐT ban hành thông tư mới), cùng trợ lý AI **Navi** tích hợp **Dual RAG (`pgvector`)**.

[![Web Production](https://img.shields.io/badge/Web_Production-aicareerguide.tech-0284c7?style=flat-square)](https://aicareerguide.tech/)
[![API Production](https://img.shields.io/badge/API_Production-Railway_FastAPI-0ea5e9?style=flat-square)](https://ai-careerguide-backend-production.up.railway.app/docs)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./LICENSE)

* **Ứng dụng Web (Production):** [https://aicareerguide.tech/](https://aicareerguide.tech/)
* **Tài liệu kỹ thuật đầy đủ (Single Source of Truth):** [docs/AI_CAREERGUIDE_SYSTEM_DOCUMENTATION.md](./docs/AI_CAREERGUIDE_SYSTEM_DOCUMENTATION.md)
* **Kho mã nguồn GitHub:** [https://github.com/DTU-C1SE-71/AI-CAREERGUIDE](https://github.com/DTU-C1SE-71/AI-CAREERGUIDE)
* **Google Drive Tài liệu dự án:** [https://drive.google.com/drive/folders/1_stC-6Y1rjGCJpCY3TQORdeRVLiuE_TO?usp=drive_link](https://drive.google.com/drive/folders/1_stC-6Y1rjGCJpCY3TQORdeRVLiuE_TO?usp=drive_link)
* **Bảng quản lý Sprint (Trello):** [https://trello.com/b/4XEY0S2O/ai-careerguide](https://trello.com/b/4XEY0S2O/ai-careerguide)

---

## 1. Tổng Quan & Năng Lực Cốt Lõi

**AI CareerGuide** theo đuổi nguyên tắc **tư vấn hướng nghiệp thuần túy (pure vocational guidance)**: đánh giá dựa trên sở thích nghề nghiệp, năng lực học tập và thiên hướng nhận thức — không lọc theo học phí hay khu vực địa lý, và tách biệt hoàn toàn phép tính điểm tất định khỏi AI sinh.

* **Khảo sát 3 bước bắt buộc đăng nhập (`/assessment`):**
  1. **Sở thích (Holland RIASEC):** 30 câu hỏi kèm 30 hình minh họa cục bộ.
  2. **Tư duy (PA3-10 v2.0):** 10 tình huống nhận thức và phong cách học tập (`RIASEC_COG_V2_10`, vẫn tương thích ngược khi đọc dữ liệu hồ sơ cũ `COG_1..8`).
  3. **Điểm số (18 tổ hợp chuẩn):** Nhập điểm theo môn và khối lớp (`Lớp 10`, `Lớp 11`, `Lớp 12`, `Đã tốt nghiệp cấp 3`).
* **Đề xuất XAI 3 Trụ cột + HA-GAE v3.1 (`/dashboard`):**
  * Trọng số cơ sở `(0.45 RIASEC, 0.35 Học thuật Z-Score CDF, 0.20 Tư duy PA3-10)` thích ứng theo khối lớp (**HA-GAE v3.1**), **trung lập giới tính** (`delta_affirmative = 0.0`), lưu ý công thái học theo **Thông tư 10/2020/TT-BLĐTBXH**, **18 quy tắc PA3 Sub-facet Veto Gate**, ngưỡng sàn Bộ GD&ĐT (`22.5 / 21.0 / 19.0 / 18.0 / 15.0`) và **Phễu 2 tầng (`REACH / TARGET / SAFETY`)**.
* **Danh mục 435 ngành & Nguyện vọng AI (`/majors`, `/majors/:id`, `/dashboard`):**
  * Tra cứu **435 ngành cấp IV (24 nhóm lĩnh vực)**, nhập chuẩn Excel (`MOET_Major_Import_Template_Standard.xlsx`), phân tích kỹ năng có cache DB (`evidence-skills-v5`), khớp nguyện vọng với **43 nghề nghiệp phổ biến ánh xạ mã ngành Bộ GD&ĐT (`ATOMIC_CAREERS`)** và đánh giá nguyện vọng AI (`/major-insights/aspiration-ai`).
* **Trợ lý AI Navi, Dual RAG (`pgvector`) & Cổng Quản trị (`/admin/*`):**
  * Trợ lý **Navi** yêu cầu đăng nhập, stream SSE theo thời gian thực (dự phòng REST JSON), lưu lịch sử hội thoại, 5 mức suy luận (`auto/low/medium/high/extra_high`), hàng rào 3 lớp chống Prompt Injection & **Zero-PII Sanitizer** (tuân thủ **Luật 91/2025/QH15**).
  * Cổng quản trị gồm: kiểm duyệt **HITL Staging** có khóa bản ghi CAS, quản lý danh mục & tái tạo cache `MajorInsight`, nhập Excel (cập nhật theo Thông tư 74/2026/TT-BGDĐT hoặc các thông tư mới của Bộ GD&ĐT), **Zero-Fabrication Trend Agent** (Tavily + Google/Bing News RSS) và màn hình trạng thái **AI Runtime chỉ đọc từ ENV** (`/admin/ai-settings`). *(Tính năng Lộ trình học tập cá nhân hóa không phát triển trong phạm vi Capstone 1 và sẽ được xem xét ở các phiên bản tương lai.)*

---

## 2. Công Nghệ & Hạ Tầng Đã Kiểm Chứng

| Tầng hệ thống | Công nghệ & Phiên bản thực tế |
| :--- | :--- |
| **Frontend** (`frontend/package.json`) | React `19.3.1`, TypeScript `~6.0.3`, Vite `^8.3.4`, Tailwind CSS `^4.3.4`, React Router `^7.18.4`, Recharts `^3.10.1`, Framer Motion `^14.9.1`, `react-markdown`, `@react-oauth/google`, `oxlint`, Playwright |
| **Backend** (`backend/requirements.txt`) | Python `3.11 / 3.12`, FastAPI `>=0.111.0`, SQLAlchemy `>=2.0.30` Async (`asyncpg` / `aiosqlite`), Pydantic `>=2.7.0`, `pgvector` (`1536` chiều), `argon2-cffi`, `PyJWT`, `scipy`, `numpy`, `httpx`, `openai`, `tavily-python`, `openpyxl`, `pypdf` |
| **Database & Migrations** | **8 Router API** · **25 bảng** (24 ORM models + `schema_migrations`), **4 ENUMs**, **9 migration có phiên bản** (`20261116_001` → `20261129_009`). Production dùng **Railway PostgreSQL 17 + `pgvector`**; cục bộ dùng Docker `pgvector:pg16` hoặc SQLite fallback. |
| **Triển khai Production** | **Vercel** (Frontend `aicareerguide.tech` + `/api/*` rewrite) → **Railway** (Backend Docker container + PostgreSQL 17 `pgvector`) |

---

## 3. Hướng Dẫn Chạy Cục Bộ & Kiểm Thử (Quickstart)

### Yêu cầu môi trường
* **Python** `3.11+` · **Node.js** `20+` · **Docker Desktop** (nếu chạy PostgreSQL + `pgvector` qua Compose; khi chạy thủ công không cấu hình Postgres, Backend tự dự phòng SQLite).

### Cách 1: Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
*Ứng dụng chạy tại `http://localhost` (nginx) và API tại `http://127.0.0.1:8000/docs`. Để phát triển nóng với Vite `:5173`, dùng `docker compose -f docker-compose.dev.yml up --build`.*

### Cách 2: Chạy thủ công Backend & Frontend
```bash
# 1. Cấu hình biến môi trường
cp .env.example .env

# 2. Khởi chạy Backend (FastAPI)
python -m venv venv
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# Linux / macOS:      source venv/bin/activate
pip install -r backend/requirements.txt
python backend/scripts/init_db.py
python backend/scripts/seed_catalog.py
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

```bash
# 3. Khởi chạy Frontend (Vite + React 19)
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

* **Giao diện:** `http://127.0.0.1:5173` · **Swagger UI:** `http://127.0.0.1:8000/docs` · **DB Health:** `http://127.0.0.1:8000/health/db`

### Kiểm thử & Kiểm tra tĩnh
```bash
# Frontend (typecheck, unit test 29/29 (5 tệp), lint, build & Playwright E2E 15/15)
cd frontend
npx tsc -b --noEmit --pretty false
npm test
npm run lint
npm run build
npm run test:e2e

# Backend Pytest (33 tệp: 606 passed, 5 skipped PostgreSQL-only, 0 failed)
cd ..
python -m pytest -v --tb=short
```

---

## 4. Tài Liệu Hệ Thống & Nhóm Tác Giả (`C1SE.71`)

* Chi tiết đầy đủ về **kiến trúc**, **9 AI Agent**, **bảng phân loại tính năng 4 nhóm**, **các lỗi/hạn chế đã biết kèm `file:line`**, **công thức toán học HA-GAE v3.1 / PA3-10 / Veto Gate**, **cấu hình ENV** và **nhật ký lưu trữ tài liệu cũ (`docs/archive/`)** được lưu duy nhất tại:
  👉 **[docs/AI_CAREERGUIDE_SYSTEM_DOCUMENTATION.md](./docs/AI_CAREERGUIDE_SYSTEM_DOCUMENTATION.md)**

### Nhóm tác giả — Capstone Team C1SE.71 (Duy Tan University)
* **Giảng viên hướng dẫn:** ThS. Phan Văn Sơn (`sonpvs@duytan.edu.vn`)

| MSSV | Họ và tên | Vai trò | Email |
| :--- | :--- | :--- | :--- |
| `29211142148` | **Nguyễn Tấn Duy** | Nhóm trưởng / Scrum Master & Full-Stack | `nguyentduy.025@gmail.com` |
| `29212736855` | **Nguyễn Tam Trung** | Kiến trúc sư Hệ thống & CSDL (Full-Stack) | `tamtrung3666@gmail.com` |
| `29214360592` | **Nguyễn Tư Cường** | Product Owner / Thuật toán XAI & Kiểm thử (QA) | `tucuong37k5@gmail.com` |
| `29219030682` | **Nguyễn Thái Hoàng Hiếu** | Thư ký & Trưởng nhóm UI/UX, Khảo sát | `nguyenthaihoanghieu3012005@gmail.com` |
| `29219065409` | **Nguyễn Thanh Long Hiển** | Trưởng nhóm AI/RAG & An toàn AI | `hiennguyen05102005@gmail.com` |

Phát hành theo giấy phép **[MIT License](./LICENSE)**.
