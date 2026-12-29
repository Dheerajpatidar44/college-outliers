from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.session import get_db
from app.models.course import Course
from app.schemas.content import StudentQuizSubmitRequest, StudentQuizSubmitResponse
from app.schemas.course import StudentCourseCardOut, StudentCourseDetailOut
from app.services import course_service, quiz_service
from app.services.material_service import serialize_student_course_detail

router = APIRouter(prefix="/student", tags=["student"])


@router.get("/courses", response_model=list[StudentCourseCardOut])
def list_published_courses(
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[StudentCourseCardOut]:
    stmt = (
        select(Course)
        .where(Course.status == "published")
        .options(selectinload(Course.days))
        .order_by(Course.created_at.desc())
    )
    if category and category.lower() != "all":
        stmt = stmt.where(Course.category == category)

    courses = list(db.scalars(stmt).all())
    return [
        StudentCourseCardOut(
            id=course.id,
            slug=course.slug,
            title=course.title,
            category=course.category,
            level=course.level,
            description=course.description,
            published_days_count=sum(1 for d in course.days if d.status == "published"),
        )
        for course in courses
    ]


@router.get("/courses/{slug}", response_model=StudentCourseDetailOut)
def get_published_course_detail(
    slug: str,
    db: Session = Depends(get_db),
) -> StudentCourseDetailOut:
    course = course_service.get_published_course_by_slug(db, slug)
    return serialize_student_course_detail(course)


@router.post("/quizzes/{quiz_id}/submit", response_model=StudentQuizSubmitResponse)
def submit_quiz(
    quiz_id: UUID,
    payload: StudentQuizSubmitRequest,
    db: Session = Depends(get_db),
) -> StudentQuizSubmitResponse:
    return quiz_service.grade_quiz_submission(db, quiz_id, payload)
