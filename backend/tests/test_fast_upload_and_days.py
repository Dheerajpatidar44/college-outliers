from pathlib import Path

from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.db.session import get_db
from app.main import app
from app.models import Base


def test_fast_upload_multiple_notes_and_reduce_days(tmp_path: Path, monkeypatch):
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

    # Create a tiny DOCX file
    docx_file = tmp_path / "note.docx"
    doc = Document()
    doc.add_heading("Sample Note", level=1)
    doc.add_paragraph("Body text.")
    doc.save(str(docx_file))

    with TestClient(app) as client:
        course = client.post(
            "/api/v1/courses",
            json={
                "title": "Fast Excel",
                "category": "Excel",
                "level": "Basic",
                "description": "Fast upload & multi-note test course.",
                "status": "draft",
                "total_days": 4,
            },
        ).json()
        cid = course["id"]
        day1_id = course["days"][0]["id"]

        # Append Note 1 (auto_publish=true publishes Day 1 + Course!)
        with docx_file.open("rb") as f:
            r1 = client.post(
                f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                files={"file": ("note1.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
                data={"slot": "handout", "mode": "append", "auto_publish": "true"},
            )
        assert r1.status_code == 201
        assert r1.json()["status"] == "published"
        assert len(r1.json()["lessons"]) == 1

        # Append Note 2 inside the SAME Day
        with docx_file.open("rb") as f:
            r2 = client.post(
                f"/api/v1/courses/{cid}/days/{day1_id}/upload-fast",
                files={"file": ("note2.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
                data={"slot": "handout", "mode": "append", "auto_publish": "true"},
            )
        assert r2.status_code == 201
        assert len(r2.json()["lessons"]) == 2

        # Course was auto-published!
        assert len(client.get("/api/v1/student/courses").json()) == 1

        # Reduce empty trailing days from 4 -> 2 succeeds
        patch_ok = client.patch(f"/api/v1/courses/{cid}", json={"total_days": 2})
        assert patch_ok.status_code == 200
        assert len(patch_ok.json()["days"]) == 2

        # Reducing below Day 1 (which has content) returns 409 Conflict
        patch_blocked = client.patch(f"/api/v1/courses/{cid}", json={"total_days": 0})
        assert patch_blocked.status_code == 409

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
