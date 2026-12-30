from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import require_approved_student
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import get_db
from app.main import app
from app.models import Base
from app.models.auth import StaffUser, User

DAY1_HANDOUT = Path(r"c:\Users\HP\Downloads\Excel Material\Excel\Day01\2_Student_Print\IOTA_DA_Excel_D01_Student_Handout.pdf")
DAY2_QUIZ = Path(r"c:\Users\HP\Downloads\Excel Material\Excel\Day02\2_Student_Print\IOTA_DA_Excel_D02_Warmup_Quiz.pdf")


@pytest.fixture()
def client(tmp_path, monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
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
    app.dependency_overrides[get_db] = override_get_db
    with TestingSession() as db:
        cm = StaffUser(email="cm@test.local", full_name="CM", password_hash=hash_password("Pass#123"), role="content_manager", is_active=True)
        stu = User(google_sub="sub-1", email="s@test.local", full_name="Student", profile_completed=True, approval_status="approved")
        db.add_all([cm, stu])
        db.commit()
        db.refresh(stu)
    app.dependency_overrides[require_approved_student] = lambda: stu

    with TestClient(app) as test_client:
        assert test_client.post("/api/v1/auth/staff/login", json={"email": "cm@test.local", "password": "Pass#123", "expected_role": "content_manager"}).status_code == 200
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_full_course_bulk_upload_and_student_quiz_flow(client: TestClient):
    # 1. Create course (starts as draft)
    res = client.post(
        "/api/v1/courses",
        json={
            "title": "Data Analysis in Excel",
            "category": "Excel",
            "level": "Basic",
            "description": "Learn Excel from Day 1 basics to PivotTables and dashboards.",
            "status": "draft",
            "total_days": 0,
        },
    )
    assert res.status_code == 201
    course = res.json()
    course_id = course["id"]
    slug = course["slug"]

    # Draft course is hidden from student API
    assert client.get("/api/v1/student/courses").json() == []

    # 2. Bulk upload real PDFs if available, else minimal DOCX/no-op quiz check
    if DAY1_HANDOUT.exists() and DAY2_QUIZ.exists():
        with DAY1_HANDOUT.open("rb") as f1, DAY2_QUIZ.open("rb") as f2:
            upload_res = client.post(
                f"/api/v1/courses/{course_id}/materials/bulk-upload",
                files=[
                    ("files", (DAY1_HANDOUT.name, f1, "application/pdf")),
                    ("files", (DAY2_QUIZ.name, f2, "application/pdf")),
                ],
                data={"auto_parse": "true"},
            )
        assert upload_res.status_code == 201
        bulk = upload_res.json()
        assert bulk["succeeded"] == 2

        detail = client.get(f"/api/v1/courses/{course_id}").json()
        assert len(detail["days"]) == 2
        day1 = detail["days"][0]
        day2 = detail["days"][1]
        assert len(day1["lessons"]) == 1
        assert len(day2["quizzes"]) == 1
        quiz = day2["quizzes"][0]
        assert quiz["status"] == "needs_review"
        assert len(quiz["questions"]) == 6

        # 3. Set verified answer keys for the quiz
        updated_questions = [
            {
                "question_text": q["question_text"],
                "options_json": q["options_json"],
                "correct_index": 1,
                "explanation": "Verified answer explanation.",
            }
            for q in quiz["questions"]
        ]
        put_res = client.put(
            f"/api/v1/quizzes/{quiz['id']}",
            json={"title": quiz["title"], "points": 50, "questions": updated_questions},
        )
        assert put_res.status_code == 200
        assert put_res.json()["status"] == "ready"

        # 4. Publish both days and course
        for day in (day1, day2):
            assert client.patch(f"/api/v1/days/{day['id']}", json={"status": "published"}).status_code == 200
        assert client.patch(f"/api/v1/courses/{course_id}", json={"status": "published"}).status_code == 200

        # 5. Student API lists published course & hides correct_index
        student_courses = client.get("/api/v1/student/courses").json()
        assert len(student_courses) == 1
        student_detail = client.get(f"/api/v1/student/courses/{slug}").json()
        student_quiz = student_detail["days"][1]["quizzes"][0]
        assert "correct_index" not in student_quiz["questions"][0]

        # 6. Server-side grading works accurately
        answers = {q["id"]: 1 for q in student_quiz["questions"]}
        submit_res = client.post(
            f"/api/v1/student/quizzes/{student_quiz['id']}/submit",
            json={"answers": answers},
        )
        assert submit_res.status_code == 200
        graded = submit_res.json()
        assert graded["correct_count"] == 6
        assert graded["score_percent"] == 100
        assert graded["points_earned"] == 50

        # 7. Download material works
        mat_id = detail["materials"][0]["id"]
        dl = client.get(f"/api/v1/materials/{mat_id}/download")
        assert dl.status_code == 200
        assert "attachment" in dl.headers.get("content-disposition", "").lower()

    # 8. Delete course cascades cleanly
    del_res = client.delete(f"/api/v1/courses/{course_id}")
    assert del_res.status_code == 200
    assert client.get(f"/api/v1/courses/{course_id}").status_code == 404
