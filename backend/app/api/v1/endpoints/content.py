from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.content import Lesson
from app.models.course import CourseDay
from app.schemas.common import MessageResponse
from app.schemas.content import LessonCreate, LessonOut, LessonUpdate, QuizOut, QuizUpdate
from app.services import quiz_service
from app.services.html_sanitizer import sanitize_lesson_html
from app.services.material_service import serialize_quiz

router = APIRouter(tags=["content"])


@router.post("/days/{day_id}/lesson", response_model=LessonOut)
def upsert_day_lesson(
    day_id: UUID,
    payload: LessonCreate,
    db: Session = Depends(get_db),
) -> LessonOut:
    day = db.scalar(select(CourseDay).where(CourseDay.id == day_id))
    if day is None:
        raise NotFoundError("Course day not found")

    clean_html = sanitize_lesson_html(payload.content_html)
    existing = db.scalar(
        select(Lesson)
        .where(Lesson.course_day_id == day_id)
        .order_by(Lesson.order_index.asc())
    )
    if existing:
        existing.title = payload.title.strip()
        existing.points = payload.points
        existing.content_html = clean_html
        lesson = existing
    else:
        lesson = Lesson(
            course_day_id=day_id,
            order_index=1,
            title=payload.title.strip(),
            points=payload.points,
            sections_json=[],
            content_html=clean_html,
        )
        db.add(lesson)

    db.commit()
    db.refresh(lesson)
    return LessonOut.model_validate(lesson)


@router.patch("/lessons/{lesson_id}", response_model=LessonOut)
def update_lesson(
    lesson_id: UUID,
    payload: LessonUpdate,
    db: Session = Depends(get_db),
) -> LessonOut:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if lesson is None:
        raise NotFoundError("Lesson not found")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key == "title" and isinstance(value, str):
            value = value.strip()
        if key == "content_html" and isinstance(value, str):
            value = sanitize_lesson_html(value)
        setattr(lesson, key, value)
    db.commit()
    db.refresh(lesson)
    return LessonOut.model_validate(lesson)


@router.delete("/lessons/{lesson_id}", response_model=MessageResponse)
def delete_lesson(lesson_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if lesson is None:
        raise NotFoundError("Lesson not found")
    db.delete(lesson)
    db.commit()
    return MessageResponse(message="Lesson deleted successfully")


@router.put("/quizzes/{quiz_id}", response_model=QuizOut)
def update_quiz(
    quiz_id: UUID,
    payload: QuizUpdate,
    db: Session = Depends(get_db),
) -> QuizOut:
    quiz = quiz_service.update_quiz_with_questions(db, quiz_id, payload)
    return serialize_quiz(quiz)


@router.delete("/quizzes/{quiz_id}", response_model=MessageResponse)
def delete_quiz(quiz_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    quiz = quiz_service.get_quiz_or_404(db, quiz_id)
    db.delete(quiz)
    db.commit()
    return MessageResponse(message="Quiz deleted successfully")
