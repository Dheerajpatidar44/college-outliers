from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.models.content import Lesson, Quiz, QuizQuestion
from app.models.course import Course, CourseDay
from app.models.material import CourseMaterial
from app.schemas.class_test import StudentTestSummaryOut
from app.schemas.course import CourseDayDetailOut, CourseDetailOut, StudentCourseDetailOut, StudentDayOut
from app.schemas.content import (
    LessonOut,
    QuizOut,
    QuizQuestionOut,
    StudentQuizOut,
    StudentQuizQuestionOut,
    StudentQuizSavedAttemptOut,
)
from app.schemas.material import MaterialOut
from app.services.parser_service import parse_handout_to_html, parse_quiz_document
from app.services.storage_service import storage_service


def serialize_material(material: CourseMaterial) -> MaterialOut:
    prefix = get_settings().api_v1_prefix
    return MaterialOut(
        id=material.id,
        course_id=material.course_id,
        course_day_id=material.course_day_id,
        slot=material.slot,  # type: ignore[arg-type]
        original_filename=material.original_filename,
        mime_type=material.mime_type,
        file_size_bytes=material.file_size_bytes,
        parse_status=material.parse_status,  # type: ignore[arg-type]
        parse_error=material.parse_error,
        download_url=f"{prefix}/materials/{material.id}/download",
        created_at=material.created_at,
    )


def serialize_quiz(quiz: Quiz) -> QuizOut:
    return QuizOut(
        id=quiz.id,
        course_day_id=quiz.course_day_id,
        source_material_id=quiz.source_material_id,
        title=quiz.title,
        points=quiz.points,
        status=quiz.status,  # type: ignore[arg-type]
        questions=[
            QuizQuestionOut.model_validate(q)
            for q in sorted(quiz.questions, key=lambda x: x.order_index)
        ],
        created_at=quiz.created_at,
        updated_at=quiz.updated_at,
    )


def serialize_student_quiz(
    quiz: Quiz,
    latest_attempt: StudentQuizSavedAttemptOut | None = None,
) -> StudentQuizOut:
    return StudentQuizOut(
        id=quiz.id,
        title=quiz.title,
        points=quiz.points,
        status=quiz.status,  # type: ignore[arg-type]
        questions=[
            StudentQuizQuestionOut(
                id=q.id,
                order_index=q.order_index,
                question_text=q.question_text,
                options_json=q.options_json,
            )
            for q in sorted(quiz.questions, key=lambda x: x.order_index)
        ],
        latest_attempt=latest_attempt,
    )


def serialize_course_detail(course: Course) -> CourseDetailOut:
    days_out: list[CourseDayDetailOut] = []
    for day in sorted(course.days, key=lambda d: d.day_number):
        days_out.append(
            CourseDayDetailOut(
                id=day.id,
                course_id=day.course_id,
                day_number=day.day_number,
                title=day.title,
                status=day.status,  # type: ignore[arg-type]
                lessons=[
                    LessonOut.model_validate(lesson)
                    for lesson in sorted(day.lessons, key=lambda l: l.order_index)
                ],
                quizzes=[serialize_quiz(quiz) for quiz in day.quizzes],
                materials=[serialize_material(m) for m in day.materials],
                created_at=day.created_at,
                updated_at=day.updated_at,
            )
        )
    return CourseDetailOut(
        id=course.id,
        slug=course.slug,
        title=course.title,
        category=course.category,
        level=course.level,
        description=course.description,
        status=course.status,  # type: ignore[arg-type]
        total_days=course.total_days,
        days=days_out,
        materials=[serialize_material(m) for m in course.materials],
        created_at=course.created_at,
        updated_at=course.updated_at,
    )


def serialize_student_course_detail(
    course: Course,
    attempts_by_quiz: dict[UUID, StudentQuizSavedAttemptOut] | None = None,
    tests_by_day: dict[UUID, list[StudentTestSummaryOut]] | None = None,
) -> StudentCourseDetailOut:
    published_days = [d for d in sorted(course.days, key=lambda d: d.day_number) if d.status == "published"]
    attempts_map = attempts_by_quiz or {}
    tests_map = tests_by_day or {}
    return StudentCourseDetailOut(
        id=course.id,
        slug=course.slug,
        title=course.title,
        category=course.category,
        level=course.level,
        description=course.description,
        days=[
            StudentDayOut(
                id=day.id,
                day_number=day.day_number,
                title=day.title,
                lessons=[
                    LessonOut.model_validate(lesson)
                    for lesson in sorted(day.lessons, key=lambda l: l.order_index)
                ],
                quizzes=[
                    serialize_student_quiz(quiz, latest_attempt=attempts_map.get(quiz.id))
                    for quiz in day.quizzes
                ],
                # Expose ONLY practice files for student download; handout/quiz PDFs stay read-only
                materials=[serialize_material(m) for m in day.materials if m.slot == "practice"],
                class_tests=tests_map.get(day.id, []),
            )
            for day in published_days
        ],
    )


def parse_material_into_day(db: Session, material: CourseMaterial) -> CourseMaterial:
    if material.slot == "practice":
        material.parse_status = "not_applicable"
        material.parse_error = None
        db.commit()
        db.refresh(material)
        return material

    if material.course_day_id is None:
        material.parse_status = "uploaded"
        material.parse_error = "Assign this file to a Day before parsing."
        db.commit()
        db.refresh(material)
        return material

    day = db.scalar(select(CourseDay).where(CourseDay.id == material.course_day_id))
    if day is None:
        raise NotFoundError("Assigned course day not found")

    file_path = storage_service.get_file_path(material.stored_filename)
    ext = file_path.suffix.lower()
    if ext not in {".pdf", ".docx"}:
        material.parse_status = "not_applicable"
        material.parse_error = None
        db.commit()
        db.refresh(material)
        return material

    try:
        if material.slot == "handout":
            title, sections, content_html = parse_handout_to_html(
                file_path,
                fallback_title=day.title,
            )
            # Cleanly upsert the Day's primary handout lesson instead of stacking duplicates
            existing_lesson = db.scalar(
                select(Lesson)
                .where(Lesson.course_day_id == day.id)
                .order_by(Lesson.order_index.asc())
            )
            if existing_lesson:
                existing_lesson.source_material_id = material.id
                existing_lesson.title = title
                existing_lesson.sections_json = sections
                existing_lesson.content_html = content_html
            else:
                db.add(
                    Lesson(
                        course_day_id=day.id,
                        source_material_id=material.id,
                        order_index=1,
                        title=title,
                        points=20,
                        sections_json=sections,
                        content_html=content_html,
                    )
                )
            if day.title.strip().lower() == f"day {day.day_number}":
                day.title = title
            material.parse_status = "parsed"
            material.parse_error = None

        elif material.slot == "quiz":
            title, questions_data = parse_quiz_document(
                file_path,
                fallback_title=f"Day {day.day_number} Quiz",
            )
            existing_quiz = db.scalar(
                select(Quiz)
                .where(Quiz.course_day_id == day.id)
                .order_by(Quiz.created_at.asc())
            )
            if existing_quiz:
                quiz = existing_quiz
                quiz.source_material_id = material.id
                quiz.title = title
                quiz.questions.clear()
                db.flush()
            else:
                quiz = Quiz(
                    course_day_id=day.id,
                    source_material_id=material.id,
                    title=title,
                    points=50,
                    status="needs_review",
                )
                db.add(quiz)
                db.flush()

            for q_data in questions_data:
                quiz.questions.append(
                    QuizQuestion(
                        order_index=q_data["order_index"],
                        question_text=q_data["question_text"],
                        options_json=q_data["options_json"],
                        correct_index=None,
                        explanation="",
                    )
                )
            quiz.status = "needs_review"
            material.parse_status = "parsed" if questions_data else "failed"
            material.parse_error = None if questions_data else "No numbered MCQ questions detected."

    except Exception as exc:
        material.parse_status = "failed"
        material.parse_error = str(exc)

    db.commit()
    db.refresh(material)
    return material
