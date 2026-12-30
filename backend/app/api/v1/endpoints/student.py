from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_approved_student
from app.core.exceptions import NotFoundError
from app.core.security import utcnow
from app.db.session import get_db
from app.models.auth import StudentLessonProgress, StudentQuizAttempt, User
from app.models.content import Lesson
from app.models.course import Course
from app.schemas.auth import LeaderboardRowOut, LessonCompleteResponse, StudentActivityOut
from app.schemas.content import StudentQuizSubmitRequest, StudentQuizSubmitResponse
from app.schemas.course import StudentCourseCardOut, StudentCourseDetailOut
from app.services import course_service, progress_service, quiz_service
from app.services.material_service import serialize_student_course_detail

router = APIRouter(
    prefix="/student",
    tags=["student"],
    dependencies=[Depends(require_approved_student)],
)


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


@router.post("/lessons/{lesson_id}/complete", response_model=LessonCompleteResponse)
def complete_lesson(
    lesson_id: UUID,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> LessonCompleteResponse:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if lesson is None:
        raise NotFoundError("Lesson not found")

    existing = db.scalar(
        select(StudentLessonProgress).where(
            StudentLessonProgress.user_id == student.id,
            StudentLessonProgress.lesson_id == lesson.id,
        )
    )
    if existing:
        points, streak, _, _ = progress_service.get_student_stats(db, student.id)
        return LessonCompleteResponse(
            lesson_id=lesson.id,
            already_completed=True,
            points_awarded=0,
            total_points=points,
            streak=streak,
        )

    db.add(
        StudentLessonProgress(
            user_id=student.id,
            lesson_id=lesson.id,
            points_awarded=lesson.points,
            completed_at=utcnow(),
        )
    )
    db.commit()
    points, streak, _, _ = progress_service.get_student_stats(db, student.id)
    return LessonCompleteResponse(
        lesson_id=lesson.id,
        already_completed=False,
        points_awarded=lesson.points,
        total_points=points,
        streak=streak,
    )


@router.post("/quizzes/{quiz_id}/submit", response_model=StudentQuizSubmitResponse)
def submit_quiz(
    quiz_id: UUID,
    payload: StudentQuizSubmitRequest,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentQuizSubmitResponse:
    result = quiz_service.grade_quiz_submission(db, quiz_id, payload)

    # Award points only on the FIRST attempt to prevent farming/double points
    previous = db.scalar(
        select(StudentQuizAttempt.id).where(
            StudentQuizAttempt.user_id == student.id,
            StudentQuizAttempt.quiz_id == quiz_id,
        )
    )
    awarded = result.points_earned if previous is None else 0

    db.add(
        StudentQuizAttempt(
            user_id=student.id,
            quiz_id=quiz_id,
            answers_json=payload.answers,
            correct_count=result.correct_count,
            total_questions=result.total_questions,
            score_percent=result.score_percent,
            points_awarded=awarded,
            created_at=utcnow(),
        )
    )
    db.commit()

    return result.model_copy(update={"points_earned": awarded})


@router.get("/activity", response_model=StudentActivityOut)
def get_my_activity(
    range: str = Query(default="weekly", pattern="^(weekly|monthly|90d|all)$"),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentActivityOut:
    return progress_service.get_student_activity(db, student.id, range_key=range)


@router.get("/leaderboard", response_model=list[LeaderboardRowOut])
def get_student_leaderboard(
    period: str = Query(default="weekly"),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> list[LeaderboardRowOut]:
    safe_period = "allTime" if period == "allTime" else "weekly"
    return progress_service.get_leaderboard(db, student.id, period=safe_period)
