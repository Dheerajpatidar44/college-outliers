from pathlib import Path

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
from app.models.auth import StaffUser, User


def test_practice_files_multi_upload_and_student_isolation(tmp_path: Path, monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    monkeypatch.setattr(get_settings(), "upload_dir", str(tmp_path / "uploads"))
    app.dependency_overrides[get_db] = override_get_db

    from app.api.deps import get_optional_student, require_approved_student
    with TestingSession() as db:
        cm = StaffUser(email="cm3@test.local", full_name="CM", password_hash=hash_password("Pass#123"), role="content_manager", is_active=True)
        stu = User(google_sub="sub-3", email="s3@test.local", full_name="Student", profile_completed=True, approval_status="approved")
        db.add_all([cm, stu])
        db.commit()
    app.dependency_overrides[require_approved_student] = lambda: stu
    app.dependency_overrides[get_optional_student] = lambda: stu

    # Create sample handout docx + multiple practice files of different types
    docx_file = tmp_path / "handout.docx"
    doc = Document()
    doc.add_heading("Day 1 Handout", level=1)
    doc.add_paragraph("Read-only handout content.")
    doc.save(str(docx_file))

    xlsx_file = tmp_path / "dataset.xlsx"
    xlsx_file.write_bytes(b"PK\x03\x04fake-excel-content")

    zip_file = tmp_path / "starter_pack.zip"
    zip_file.write_bytes(b"PK\x03\x04fake-zip-content")

    txt_file = tmp_path / "instructions.txt"
    txt_file.write_text("Practice instructions", encoding="utf-8")

    with TestClient(app) as client:
        assert client.post("/api/v1/auth/staff/login", json={"email": "cm3@test.local", "password": "Pass#123", "expected_role": "content_manager"}).status_code == 200
        course = client.post(
            "/api/v1/courses",
            json={
                "title": "Excel Practice Test",
                "category": "Excel",
                "level": "Basic",
                "description": "Tests practice file isolation and downloads.",
                "status": "draft",
                "total_days": 2,
            },
        ).json()
        cid = course["id"]
        slug = course["slug"]
        day1_id = course["days"][0]["id"]

        # Upload a handout (should NOT be exposed to students as downloadable)
        with docx_file.open("rb") as f:
            r_handout = client.post(
                f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                files={"file": ("handout.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
                data={"slot": "handout", "mode": "append", "auto_publish": "true"},
            )
        assert r_handout.status_code == 201

        # Upload 3 practice files of different extensions into the same Day
        for path, mime in [
            (xlsx_file, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
            (zip_file, "application/zip"),
            (txt_file, "text/plain"),
        ]:
            with path.open("rb") as f:
                r = client.post(
                    f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                    files={"file": (path.name, f, mime)},
                    data={"slot": "practice", "mode": "append", "auto_publish": "true"},
                )
            assert r.status_code == 201
            practice_rows = [m for m in r.json()["materials"] if m["slot"] == "practice"]
            assert all(m["parse_status"] == "not_applicable" for m in practice_rows)

        # Student course detail MUST expose ONLY practice files (3), zero handout files
        student_res = client.get(f"/api/v1/student/courses/{slug}")
        assert student_res.status_code == 200
        day1_materials = student_res.json()["days"][0]["materials"]
        assert len(day1_materials) == 3
        assert {m["slot"] for m in day1_materials} == {"practice"}
        assert {m["original_filename"] for m in day1_materials} == {
            "dataset.xlsx",
            "starter_pack.zip",
            "instructions.txt",
        }

        # Every practice file MUST be downloadable as attachment
        for m in day1_materials:
            dl = client.get(m["download_url"])
            assert dl.status_code == 200
            assert "attachment" in dl.headers.get("content-disposition", "").lower()

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
