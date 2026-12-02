# -*- coding: utf-8 -*-
"""
Chay cac test case API trong file Excel AI CareerGuide.
Dung: python run_api_tests.py
Yeu cau: backend dang chay o http://127.0.0.1:8000, da tao tai khoan admin.
Ket qua: in bang PASS/FAIL va ghi file api_results.json (cung thu muc).
Khong ghi gi vao database ngoai vai ban ghi test cua tai khoan admin.
"""
import base64
import getpass
import json
import sys
import time
import uuid

import httpx

BASE = "http://127.0.0.1:8000"
API = BASE + "/api/v1"
client = httpx.Client(timeout=40)
RESULTS = []


def record(sheet, no, name, ok, detail=""):
    RESULTS.append({"sheet": sheet, "case": no, "name": name,
                    "result": "PASS" if ok else "FAIL", "detail": str(detail)[:300]})
    print(f"[{'PASS' if ok else 'FAIL'}] {sheet}-{no:<3} {name}  {('| ' + str(detail)[:110]) if (detail and not ok) else ''}")


def run(sheet, no, name, fn):
    try:
        ok, detail = fn()
        record(sheet, no, name, ok, detail)
    except Exception as exc:  # noqa: BLE001
        RESULTS.append({"sheet": sheet, "case": no, "name": name, "result": "ERROR", "detail": repr(exc)[:300]})
        print(f"[ERROR] {sheet}-{no:<3} {name}  | {exc!r}"[:200])


def status_is(resp, *codes):
    return resp.status_code in codes, f"status={resp.status_code} body={resp.text[:160]}"


def main():
    # ---- reachability
    try:
        client.get(BASE + "/health")
    except Exception as exc:  # noqa: BLE001
        print("Khong ket noi duoc backend tai", BASE, "->", exc)
        sys.exit(1)

    email = input("Email admin [admin@example.com]: ").strip() or "admin@example.com"
    password = getpass.getpass("Mat khau admin (an khi go): ")
    r = client.post(f"{API}/identity/login", json={"email": email, "password": password})
    if r.status_code != 200:
        print("Dang nhap admin that bai:", r.status_code, r.text[:200])
        sys.exit(1)
    token = r.json().get("access_token") or r.json().get("token")
    H = {"Authorization": f"Bearer {token}"}
    print("Da dang nhap admin. Bat dau chay case...\n")

    # ================= SYSTEM =================
    run("SYSTEM", 1, "Health endpoint", lambda: status_is(client.get(BASE + "/health"), 200))
    run("SYSTEM", 2, "Database health endpoint", lambda: status_is(client.get(BASE + "/api/health/db"), 200))
    run("SYSTEM", 4, "Swagger UI available", lambda: status_is(client.get(BASE + "/docs"), 200))

    # ================= AUTH =================
    run("AUTH", 3, "Registration invalid email format",
        lambda: status_is(client.post(f"{API}/identity/register/request-otp", json={
            "email": "abc.com", "password": "Abc@12345", "full_name": "Nguyen Van A",
            "gender": "Nam", "grade_level": "Lớp 12"}), 422))
    run("AUTH", 8, "Registration full name shorter than 2",
        lambda: status_is(client.post(f"{API}/identity/register/request-otp", json={
            "email": "x1@example.com", "password": "Abc@12345", "full_name": "A",
            "gender": "Nam", "grade_level": "Lớp 12"}), 422))
    run("AUTH", 9, "Registration with already registered email",
        lambda: status_is(client.post(f"{API}/identity/register/request-otp", json={
            "email": email, "password": "Abc@12345", "full_name": "Nguyen Van A",
            "gender": "Nam", "grade_level": "Lớp 12"}), 409))
    run("AUTH", 15, "OTP with invalid format",
        lambda: status_is(client.post(f"{API}/identity/register/verify-otp", json={
            "email": "x2@example.com", "otp": "12ab56"}), 422))

    def cooldown():
        em = f"cool{uuid.uuid4().hex[:8]}@example.com"
        body = {"email": em, "password": "Abc@12345", "full_name": "Nguyen Van A",
                "gender": "Nam", "grade_level": "Lớp 12"}
        first = client.post(f"{API}/identity/register/request-otp", json=body)
        if first.status_code != 200:
            return False, f"lan 1 khong tra 200 (status={first.status_code}): can cau hinh gui mail/OTP truoc"
        second = client.post(f"{API}/identity/register/request-otp", json=body)
        return second.status_code == 429, f"lan 2 status={second.status_code}"
    run("AUTH", 16, "Resend OTP inside the cooldown window", cooldown)

    run("AUTH", 19, "Login with non-existent email",
        lambda: status_is(client.post(f"{API}/identity/login", json={"email": "unknown@example.com", "password": "Abc@12345"}), 401))
    run("AUTH", 20, "Login with empty fields",
        lambda: status_is(client.post(f"{API}/identity/login", json={"email": "", "password": ""}), 422))
    run("AUTH", 22, "Get current user with valid token", lambda: status_is(client.get(f"{API}/identity/me", headers=H), 200))
    run("AUTH", 23, "Get current user without token", lambda: status_is(client.get(f"{API}/identity/me"), 401))

    # ================= PROFILE =================
    run("PROFILE", 3, "Forgot password invalid email",
        lambda: status_is(client.post(f"{API}/identity/forgot-password", json={"email": "abc"}), 422))

    def forgot_cooldown():
        a = client.post(f"{API}/identity/forgot-password", json={"email": email})
        b = client.post(f"{API}/identity/forgot-password", json={"email": email})
        return (a.status_code == 200 and b.status_code == 429), f"lan1={a.status_code} lan2={b.status_code}"
    run("PROFILE", 4, "Resend reset OTP inside cooldown", forgot_cooldown)

    run("PROFILE", 9, "Update profile with valid data",
        lambda: status_is(client.put(f"{API}/identity/profile", headers=H, json={
            "full_name": "Admin Test", "gender": "Nam", "grade_level": "Lớp 12"}), 200))
    run("PROFILE", 10, "Update profile name shorter than 2",
        lambda: status_is(client.put(f"{API}/identity/profile", headers=H, json={"full_name": "B"}), 422))
    run("PROFILE", 11, "Update profile without token",
        lambda: status_is(client.put(f"{API}/identity/profile", json={"full_name": "Nguyen Van B"}), 401))
    run("PROFILE", 13, "Record a data-processing consent",
        lambda: status_is(client.post(f"{API}/identity/consent", headers=H, json={
            "consent_type": "DATA_PROCESSING", "is_granted": True}), 200))

    def consents_list():
        r = client.get(f"{API}/identity/consents", headers=H)
        ok = r.status_code == 200 and isinstance(r.json(), list) and len(r.json()) >= 1
        return ok, f"status={r.status_code} body={r.text[:160]}"
    run("PROFILE", 14, "List own consents", consents_list)

    def consent_no_token():
        a = client.post(f"{API}/identity/consent", json={"consent_type": "DATA_PROCESSING", "is_granted": True})
        b = client.get(f"{API}/identity/consents")
        return (a.status_code == 401 and b.status_code == 401), f"post={a.status_code} get={b.status_code}"
    run("PROFILE", 15, "Consent endpoints without token", consent_no_token)

    # ================= ASSESSMENT =================
    run("ASSESSMENT", 2, "Load active question set",
        lambda: status_is(client.get(f"{API}/assessment/active-questions"), 200))
    run("ASSESSMENT", 13, "Save RIASEC without token",
        lambda: status_is(client.post(f"{API}/assessment/riasec", json={"raw_responses": {"R1": 3}}), 401))
    run("ASSESSMENT", 16, "RIASEC unsupported question code",
        lambda: status_is(client.post(f"{API}/assessment/riasec", headers=H, json={"raw_responses": {"X9": 3}}), 422))
    run("ASSESSMENT", 17, "RIASEC payload with 61 answers",
        lambda: status_is(client.post(f"{API}/assessment/riasec", headers=H, json={
            "raw_responses": {f"Z{i}": 3 for i in range(61)}}), 422))

    def alias_case():
        full = {f"{d}{i}": 4 for d in "RIASEC" for i in range(1, 6)}
        base_r = client.post(f"{API}/assessment/riasec", headers=H, json={"raw_responses": full})
        alias = {("1-%d" % (k)): 4 for k in range(30)}
        alias_r = client.post(f"{API}/assessment/riasec", headers=H, json={"raw_responses": alias})
        if base_r.status_code != 200 or alias_r.status_code != 200:
            return False, f"canonical={base_r.status_code} alias={alias_r.status_code}"
        return base_r.json().get("riasec_scores") == alias_r.json().get("riasec_scores"), \
            f"canonical={base_r.json().get('riasec_scores')} alias={alias_r.json().get('riasec_scores')}"
    run("ASSESSMENT", 18, "RIASEC legacy alias codes map to canonical codes", alias_case)

    run("ASSESSMENT", 20, "RIASEC direct vector mixed with raw answers",
        lambda: status_is(client.post(f"{API}/assessment/riasec", headers=H, json={
            "raw_responses": {"R1": 3},
            "riasec_scores": {"R": .5, "I": .5, "A": .5, "S": .5, "E": .5, "C": .5}}), 422))

    def vector_invalid():
        a = client.post(f"{API}/assessment/riasec", headers=H, json={
            "riasec_scores": {"R": 1.2, "I": .5, "A": .5, "S": .5, "E": .5, "C": .5}})
        b = client.post(f"{API}/assessment/riasec", headers=H, json={
            "riasec_scores": {"R": .5, "I": .5, "A": .5, "S": .5, "E": .5}})
        return (a.status_code == 422 and b.status_code == 422), f"value1.2={a.status_code} missing={b.status_code}"
    run("ASSESSMENT", 21, "RIASEC direct vector with invalid values", vector_invalid)

    run("ASSESSMENT", 22, "Cognitive preference with an invalid option",
        lambda: status_is(client.post(f"{API}/assessment/cognitive-preferences", headers=H, json={
            "abstract_thinking": "extreme"}), 422))
    run("ASSESSMENT", 24, "Diagnostic check with score out of range",
        lambda: status_is(client.post(f"{API}/assessment/diagnostic-checks", headers=H, json={
            "checks": [{"skill_code": "python", "score": 11, "score_scale": 10}]}), 422))

    # luu hoc luc + RIASEC hop le de cac case recommender phia sau co du lieu
    client.post(f"{API}/assessment/riasec", headers=H, json={"raw_responses": {f"{d}{i}": 4 for d in "RIASEC" for i in range(1, 6)}})
    client.post(f"{API}/assessment/grades", headers=H, json={"grades": {"Toán": 8.5, "Vật lý": 7.5, "Hóa học": 8.0, "Tiếng Anh": 8.0, "Ngữ văn": 7.5}})

    # ================= RECOMMEND =================
    run("RECOMMEND", 10, "Recommend without token",
        lambda: status_is(client.post(f"{API}/recommender/recommend", json={"top_k": 5}), 401))
    run("RECOMMEND", 11, "Recommend with top_k = 0",
        lambda: status_is(client.post(f"{API}/recommender/recommend", headers=H, json={"top_k": 0}), 422))
    run("RECOMMEND", 12, "Recommend with top_k = 501",
        lambda: status_is(client.post(f"{API}/recommender/recommend", headers=H, json={"top_k": 501}), 422))

    def default_topk():
        t0 = time.time()
        r = client.post(f"{API}/recommender/recommend", headers=H, json={})
        dt = time.time() - t0
        if r.status_code != 200:
            return False, f"status={r.status_code} body={r.text[:160]}"
        data = r.json()
        items = data.get("recommendations") or data.get("majors") or data.get("items") or (data if isinstance(data, list) else [])
        scores = [m.get("overall_score", 0) for m in items]
        ordered = scores == sorted(scores, reverse=True)
        return (0 < len(items) <= 10 and ordered), f"so_nganh={len(items)} sap_xep_giam_dan={ordered} thoi_gian={dt:.2f}s"
    run("RECOMMEND", 13, "Recommend with default top_k", default_topk)
    run("RECOMMEND", 22, "Dashboard overview data",
        lambda: status_is(client.get(f"{API}/recommender/dashboard/overview", headers=H), 200))

    # ================= CATALOG =================
    majors = []

    def list_majors():
        r = client.get(f"{API}/taxonomy/majors")
        if r.status_code == 200 and isinstance(r.json(), list):
            majors.extend(r.json())
        return (r.status_code == 200 and len(majors) > 0), f"status={r.status_code} so_nganh={len(majors)}"
    run("CATALOG", 12, "List majors from the taxonomy API", list_majors)

    def get_major():
        if not majors:
            return False, "khong co danh sach nganh"
        code = majors[0].get("major_code") or majors[0].get("code")
        r = client.get(f"{API}/taxonomy/majors/{code}")
        return r.status_code == 200, f"code={code} status={r.status_code}"
    run("CATALOG", 13, "Get a major by a valid code", get_major)
    run("CATALOG", 14, "Get a major by an unknown code",
        lambda: status_is(client.get(f"{API}/taxonomy/majors/INVALID"), 404))

    def blocks_skills():
        a = client.get(f"{API}/taxonomy/subject-blocks")
        b = client.get(f"{API}/taxonomy/skills")
        ok = a.status_code == 200 and b.status_code == 200 and len(a.json()) > 0 and len(b.json()) > 0
        return ok, f"blocks={a.status_code}/{len(a.json()) if a.status_code == 200 else '-'} skills={b.status_code}/{len(b.json()) if b.status_code == 200 else '-'}"
    run("CATALOG", 15, "List subject blocks and skills", blocks_skills)

    # ================= ROADMAP =================
    code0 = (majors[0].get("major_code") or majors[0].get("code")) if majors else "7480201"
    run("ROADMAP", 1, "Get roadmap of a valid major", lambda: status_is(client.get(f"{API}/roadmap/roadmaps/{code0}"), 200))
    run("ROADMAP", 2, "Get roadmap of an unknown major", lambda: status_is(client.get(f"{API}/roadmap/roadmaps/INVALID"), 404))
    run("ROADMAP", 4, "Gap analysis without token", lambda: status_is(client.get(f"{API}/roadmap/gap-analysis/{code0}"), 401))
    run("ROADMAP", 5, "Gap analysis for a student with saved data", lambda: status_is(client.get(f"{API}/roadmap/gap-analysis/{code0}", headers=H), 200))
    run("ROADMAP", 8, "Personalized roadmap without token",
        lambda: status_is(client.post(f"{API}/roadmap/roadmaps/{code0}/personalized", json={}), 401))

    # ================= ADMIN =================
    def staging_by_status():
        r = client.get(f"{API}/rag-governance/staging", headers=H, params={"status": "PENDING"})
        if r.status_code != 200:
            return False, f"status={r.status_code} body={r.text[:160]}"
        data = r.json()
        items = data if isinstance(data, list) else data.get("items", [])
        return all(str(i.get("status", "")).upper() == "PENDING" for i in items), f"so_ban_ghi={len(items)}"
    run("ADMIN", 6, "List staging records by status", staging_by_status)

    def template():
        r = client.get(f"{API}/taxonomy/template-excel", headers=H)
        ok = r.status_code == 200 and r.content[:2] == b"PK"
        return ok, f"status={r.status_code} bytes={len(r.content)}"
    run("ADMIN", 10, "Download the import template", template)

    run("ADMIN", 12, "Import an unsupported file type",
        lambda: status_is(client.post(f"{API}/taxonomy/import-excel", headers=H, params={"preview_only": "true"},
                                      files={"file": ("test.pdf", b"%PDF-1.4 test", "application/pdf")}), 422))
    run("ADMIN", 13, "Import a file larger than 10 MB",
        lambda: status_is(client.post(f"{API}/taxonomy/import-excel", headers=H, params={"preview_only": "true"},
                                      files={"file": ("big.csv", b"a" * (11 * 1024 * 1024), "text/csv")}), 413))
    run("ADMIN", 17, "View trend agent status", lambda: status_is(client.get(f"{API}/taxonomy/trend-agent/status", headers=H), 200))

    def ai_status():
        r = client.get(f"{API}/admin/ai-config", headers=H)
        if r.status_code != 200:
            return False, f"status={r.status_code} body={r.text[:160]}"
        leaked = "sk-" in r.text
        return (not leaked), "co chuoi 'sk-' trong phan hoi (nghi lo khoa)" if leaked else "khong lo khoa"
    run("ADMIN", 20, "Read AI configuration status (key masked)", ai_status)

    # ================= SECURITY =================
    def guests_rejected():
        calls = [("get", "/rag-governance/staging"), ("post", "/taxonomy/import-excel"), ("get", "/admin/ai-config")]
        out = []
        for m, p in calls:
            out.append(getattr(client, m)(API + p).status_code)
        return all(c == 401 for c in out), f"ma tra ve={out}"
    run("SECURITY", 1, "Admin endpoints reject guests", guests_rejected)
    run("SECURITY", 3, "Admin endpoints accept admins",
        lambda: status_is(client.get(f"{API}/rag-governance/staging", headers=H), 200))

    def sqli():
        r = client.post(f"{API}/identity/login", json={"email": "' OR '1'='1", "password": "' OR '1'='1"})
        return r.status_code in (401, 422), f"status={r.status_code}"
    run("SECURITY", 6, "SQL injection in the login form", sqli)

    def jwt_validity():
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        claims = json.loads(base64.urlsafe_b64decode(payload))
        remain = claims["exp"] - time.time()
        return 23 * 3600 < remain < 25 * 3600, f"con lai {remain / 3600:.1f} gio"
    run("SECURITY", 10, "JWT validity period about 24 hours", jwt_validity)

    def enumeration():
        a = client.post(f"{API}/identity/login", json={"email": "unknown@example.com", "password": "Abc@12345"})
        b = client.post(f"{API}/identity/login", json={"email": email, "password": "Wrong@12345"})
        same_login = a.status_code == b.status_code and a.text == b.text
        c = client.post(f"{API}/identity/forgot-password", json={"email": f"nobody{uuid.uuid4().hex[:6]}@example.com"})
        return same_login and c.status_code == 200, f"login_giong_nhau={same_login} forgot_email_la={c.status_code}"
    run("SECURITY", 13, "Account enumeration is not possible", enumeration)

    def cors():
        r = client.options(f"{API}/identity/login", headers={
            "Origin": "https://evil.example.com", "Access-Control-Request-Method": "POST"})
        allow = r.headers.get("access-control-allow-origin")
        return allow in (None, "") or allow != "https://evil.example.com" and allow != "*", f"allow-origin={allow}"
    run("SECURITY", 14, "Request from a non-allowed origin", cors)

    # ---------- tong ket ----------
    print("\n" + "=" * 70)
    p = sum(1 for r in RESULTS if r["result"] == "PASS")
    f = sum(1 for r in RESULTS if r["result"] == "FAIL")
    e = sum(1 for r in RESULTS if r["result"] == "ERROR")
    print(f"Tong: {len(RESULTS)} case | PASS {p} | FAIL {f} | ERROR {e}")
    with open("api_results.json", "w", encoding="utf-8") as fh:
        json.dump({"run_at": time.strftime("%d/%m/%Y %H:%M"), "results": RESULTS}, fh, ensure_ascii=False, indent=2)
    print("Da ghi file api_results.json trong thu muc hien tai. Gui file nay + toan bo output o tren cho Claude.")


if __name__ == "__main__":
    main()
