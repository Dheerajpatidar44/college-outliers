from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import AppError, NotFoundError
from app.models.content import Quiz, QuizQuestion
from app.schemas.content import (
    GradedQuestionResult,
    QuizUpdate,
    StudentQuizSubmitRequest,
    StudentQuizSubmitResponse,
)


def get_quiz_or_404(db: Session, quiz_id: UUID) -> Quiz:
    quiz = db.scalar(
        select(Quiz).where(Quiz.id == quiz_id).options(selectinload(Quiz.questions))
    )
    if quiz is None:
        raise NotFoundError("Quiz not found")
    return quiz


def update_quiz_with_questions(db: Session, quiz_id: UUID, payload: QuizUpdate) -> Quiz:
    quiz = get_quiz_or_404(db, quiz_id)
    if payload.title is not None:
        quiz.title = payload.title.strip()
    if payload.points is not None:
        quiz.points = payload.points

    # Validate answer indexes against options length
    for idx, q in enumerate(payload.questions, start=1):
        if q.correct_index is not None and q.correct_index >= len(q.options_json):
            raise AppError(
                f"Question {idx}: correct_index ({q.correct_index}) is out of range for {len(q.options_json)} options",
                status_code=400,
                code="INVALID_CORRECT_INDEX",
            )

    # Replace questions cleanly to guarantee exact ordering
    quiz.questions.clear()
    db.flush()

    all_have_answers = len(payload.questions) > 0
    for idx, q in enumerate(payload.questions, start=1):
        if q.correct_index is None:
            all_have_answers = False
        quiz.questions.append(
            QuizQuestion(
                order_index=q.order_index or idx,
                question_text=q.question_text.strip(),
                options_json=[opt.strip() for opt in q.options_json],
                correct_index=q.correct_index,
                explanation=q.explanation.strip(),
            )
        )

    quiz.status = "ready" if all_have_answers else "needs_review"
    db.commit()
    return get_quiz_or_404(db, quiz.id)


def grade_quiz_submission(
    db: Session,
    quiz_id: UUID,
    payload: StudentQuizSubmitRequest,
) -> StudentQuizSubmitResponse:
    quiz = get_quiz_or_404(db, quiz_id)
    questions = sorted(quiz.questions, key=lambda q: q.order_index)
    if not questions:
        raise AppError("This quiz has no questions yet", status_code=400, code="EMPTY_QUIZ")

    if quiz.status != "ready" or any(q.correct_index is None for q in questions):
        raise AppError(
            "This quiz's answer key is not ready yet. Please try again later.",
            status_code=409,
            code="QUIZ_NOT_READY",
        )

    total = len(questions)
    base_pts = quiz.points // total
    remainder = quiz.points % total

    results: list[GradedQuestionResult] = []
    correct_count = 0
    points_earned = 0

    for idx, question in enumerate(questions):
        q_points = base_pts + (1 if idx < remainder else 0)
        selected = payload.answers.get(str(question.id))
        is_correct = selected is not None and selected == question.correct_index
        earned = q_points if is_correct else 0
        if is_correct:
            correct_count += 1
            points_earned += earned

        results.append(
            GradedQuestionResult(
                question_id=question.id,
                selected_index=selected,
                correct_index=question.correct_index,
                is_correct=is_correct,
                points_earned=earned,
                explanation=question.explanation,
            )
        )

    score_percent = round((correct_count / total) * 100)
    wrong_count = total - correct_count

    return StudentQuizSubmitResponse(
        quiz_id=quiz.id,
        total_questions=total,
        correct_count=correct_count,
        wrong_count=wrong_count,
        score_percent=score_percent,
        points_total=quiz.points,
        points_earned=points_earned,
        results=results,
    )
