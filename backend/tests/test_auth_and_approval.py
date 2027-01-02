from pathlib import Path
from unittest.mock import patch

from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import get_db
from app.main import app
from app.models import Base
from app.models.auth import StaffUser
from app.services.google_auth_service import GoogleIdentity


def _make_test_env(tmp_path: Path, monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    settings = get_settings()
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path / "uploads"))
    monkeypatch.setattr(settings, "whatsapp_otp_provider", "console")
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "cookie_secure", False)
    app.dependency_overrides[get_db] = override_get_db
    return engine, TestingSession


def test_full_student_google_otp_pm_approval_and_rbac_flow(tmp_path: Path, monkeypatch):
    engine, TestingSession = _make_test_env(tmp_path, monkeypatch)

    # Seed CM and PM staff users
    with TestingSession() as db:
        db.add(
            StaffUser(
                email="pm@test.local",
                full_name="Test PM",
                password_hash=hash_password("PmPass#123"),
                role="program_manager",
                is_active=True,
            )
        )
        db.add(
            StaffUser(
                email="cm@test.local",
                full_name="Test CM",
                password_hash=hash_password("CmPass#123"),
                role="content_manager",
                is_active=True,
            )
        )
        db.commit()

    # Create sample docx + practice xlsx
    handout_file = tmp_path / "handout.docx"
    doc = Document()
    doc.add_heading("Day 1 Notes", level=1)
    doc.add_paragraph("Sample notes body.")
    doc.save(str(handout_file))
    practice_file = tmp_path / "sheet.xlsx"
    practice_file.write_bytes(b"PK\x03\x04fake-xlsx")

    captured_otps: list[str] = []

    def fake_send_otp(phone: str, code: str) -> None:
        captured_otps.append(code)

    fake_google = GoogleIdentity(
        sub="google-sub-123",
        email="riya@example.com",
        full_name="Riya Sharma",
        avatar_url="https://example.com/riya.png",
    )

    with TestClient(app) as client:
        # 1. Unauthenticated access MUST be blocked
        assert client.get("/api/v1/courses").status_code == 401
        assert client.get("/api/v1/student/courses").status_code == 401
        assert client.get("/api/v1/program-manager/students").status_code == 401

        # 2. Content Manager logs in via separate staff login & publishes course with handout + practice
        assert client.post(
            "/api/v1/auth/staff/login",
            json={"email": "cm@test.local", "password": "wrong", "expected_role": "content_manager"},
        ).status_code == 401
        assert client.post(
            "/api/v1/auth/staff/login",
            json={"email": "cm@test.local", "password": "CmPass#123", "expected_role": "program_manager"},
        ).status_code == 403

        cm_login = client.post(
            "/api/v1/auth/staff/login",
            json={"email": "cm@test.local", "password": "CmPass#123", "expected_role": "content_manager"},
        )
        assert cm_login.status_code == 200
        assert "co_staff_session" in cm_login.cookies

        course = client.post(
            "/api/v1/courses",
            json={
                "title": "Auth Excel",
                "category": "Excel",
                "level": "Basic",
                "description": "Protected Excel course.",
                "status": "published",
                "total_days": 1,
            },
        ).json()
        cid = course["id"]
        slug = course["slug"]
        day1_id = course["days"][0]["id"]

        with handout_file.open("rb") as f:
            r_h = client.post(
                f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                files={"file": ("handout.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
                data={"slot": "handout", "mode": "append", "auto_publish": "true"},
            )
        assert r_h.status_code == 201
        lesson_id = r_h.json()["lessons"][0]["id"]
        handout_mat_id = next(m["id"] for m in r_h.json()["materials"] if m["slot"] == "handout")

        with practice_file.open("rb") as f:
            r_p = client.post(
                f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                files={"file": ("sheet.xlsx", f, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
                data={"slot": "practice", "mode": "append", "auto_publish": "true"},
            )
        assert r_p.status_code == 201
        practice_mat_id = next(m["id"] for m in r_p.json()["materials"] if m["slot"] == "practice")

        # 3. CM logs out; Student signs in with Google (first time -> incomplete profile)
        client.post("/api/v1/auth/staff/logout")
        with patch("app.api.v1.endpoints.auth.verify_google_credential", return_value=fake_google):
            s_login = client.post("/api/v1/auth/student/google", json={"credential": "x" * 30})
        assert s_login.status_code == 200
        student_data = s_login.json()
        assert student_data["profile_completed"] is False
        assert student_data["approval_status"] == "incomplete"
        assert "co_student_session" in s_login.cookies

        # Student MUST be blocked from courses, downloads, and manager APIs
        assert client.get("/api/v1/student/courses").status_code == 403
        assert client.get(f"/api/v1/materials/{practice_mat_id}/download").status_code == 403
        assert client.get("/api/v1/courses").status_code == 401

        # 4. Complete profile blocked before WhatsApp OTP
        assert client.post(
            "/api/v1/auth/student/complete-profile",
            json={"full_name": "Riya Sharma", "occupation": "College Student", "whatsapp_opt_in": True},
        ).status_code == 400

        # Send WhatsApp OTP + cooldown check + wrong OTP + correct OTP
        with patch("app.api.v1.endpoints.auth.send_whatsapp_otp", side_effect=fake_send_otp):
            otp_res = client.post(
                "/api/v1/auth/student/whatsapp/send-otp",
                json={"whatsapp_number": "9876543210"},
            )
            assert otp_res.status_code == 200
            assert otp_res.json()["phone_number"] == "+919876543210"
            assert client.post(
                "/api/v1/auth/student/whatsapp/send-otp",
                json={"whatsapp_number": "9876543210"},
            ).status_code == 429

        assert client.post(
            "/api/v1/auth/student/whatsapp/verify-otp",
            json={"whatsapp_number": "9876543210", "otp_code": "000000" if captured_otps[0] != "000000" else "111111"},
        ).status_code == 400

        verify_res = client.post(
            "/api/v1/auth/student/whatsapp/verify-otp",
            json={"whatsapp_number": "9876543210", "otp_code": captured_otps[0]},
        )
        assert verify_res.status_code == 200
        assert verify_res.json()["verified"] is True

        # Submit profile (ONLY full_name + verified WhatsApp OTP required — no occupation!)
        prof_res = client.post(
            "/api/v1/auth/student/complete-profile",
            json={
                "full_name": "Riya Sharma",
                "whatsapp_opt_in": True,
            },
        )
        assert prof_res.status_code == 200
        assert prof_res.json()["profile_completed"] is True
        assert prof_res.json()["approval_status"] == "pending"

        # Pending student STILL blocked from courses & practice download
        assert client.get("/api/v1/student/courses").status_code == 403
        assert client.get(f"/api/v1/materials/{practice_mat_id}/download").status_code == 403

        # 5. PM logs in (SAME browser client — separate cookie!) and approves student
        pm_login = client.post(
            "/api/v1/auth/staff/login",
            json={"email": "pm@test.local", "password": "PmPass#123", "expected_role": "program_manager"},
        )
        assert pm_login.status_code == 200

        pending_list = client.get("/api/v1/program-manager/students?status=pending").json()
        assert pending_list["counts"]["pending"] == 1
        assert pending_list["students"][0]["id"] == student_data["id"]

        approve_res = client.post(f"/api/v1/program-manager/students/{student_data['id']}/approve")
        assert approve_res.status_code == 200
        assert approve_res.json()["approval_status"] == "approved"

        # Staff logs out; student cookie is STILL intact in the same browser!
        client.post("/api/v1/auth/staff/logout")
        assert client.get("/api/v1/auth/student/me").json()["approval_status"] == "approved"

        # 6. Approved student accesses course + practice file ONLY (handout download blocked!)
        assert client.get(f"/api/v1/student/courses/{slug}").status_code == 200
        assert client.get(f"/api/v1/materials/{practice_mat_id}/download").status_code == 200
        assert client.get(f"/api/v1/materials/{handout_mat_id}/download").status_code == 403

        # 7. Real lesson completion (idempotent — no double points!) + activity + leaderboard
        c1 = client.post(f"/api/v1/student/lessons/{lesson_id}/complete").json()
        c2 = client.post(f"/api/v1/student/lessons/{lesson_id}/complete").json()
        assert c1["points_awarded"] == 20
        assert c2["already_completed"] is True
        assert c2["points_awarded"] == 0
        assert c2["total_points"] == 20

        act = client.get("/api/v1/student/activity").json()
        assert act["total_points"] == 20
        assert len(act["weekly_points"]) == 7
        assert act["items_total"] == 1
        assert act["has_more"] is False

        act_quiz = client.get("/api/v1/student/activity?item_type=quiz").json()
        assert act_quiz["items_total"] == 0
        assert act_quiz["items"] == []

        board = client.get("/api/v1/student/leaderboard?period=weekly&page=1&page_size=4").json()
        assert board["total_participants"] == 1
        assert board["page"] == 1
        assert board["total_pages"] == 1
        assert len(board["entries"]) == 1
        assert board["entries"][0]["is_current_user"] is True
        assert board["entries"][0]["points"] == 20
        assert board["my_rank"]["rank"] == 1
        assert board["my_rank"]["points"] == 20

        # Global student search returns published course + lesson deep-link
        search_res = client.get("/api/v1/student/search?q=Excel").json()
        assert any(r["type"] == "course" and r["title"] == "Auth Excel" for r in search_res["results"])
        assert client.get("/api/v1/student/search?q=a").json()["results"] == []

        # 8. PM suspends student -> student session immediately revoked (401)
        client.post(
            "/api/v1/auth/staff/login",
            json={"email": "pm@test.local", "password": "PmPass#123", "expected_role": "program_manager"},
        )
        assert client.post(
            f"/api/v1/program-manager/students/{student_data['id']}/suspend",
            json={"reason": "Test suspend"},
        ).status_code == 200
        assert client.get("/api/v1/auth/student/me").status_code == 401

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
