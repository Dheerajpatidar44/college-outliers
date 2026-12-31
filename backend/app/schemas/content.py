from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    course_day_id: UUID
    source_material_id: UUID | None
    order_index: int 
    title: str
    points: int
    sections_json: list[dict[str, Any]]
    content_html: str = ""
    created_at: datetime
    updated_at: datetime


class LessonCreate(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    points: int = Field(default=20, ge=0, le=10000)
    content_html: str = ""


class LessonUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    points: int | None = Field(default=None, ge=0, le=10000)
    sections_json: list[dict[str, Any]] | None = None
    content_html: str | None = None


class QuizQuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_index: int
    question_text: str
    options_json: list[str]
    correct_index: int | None
    explanation: str


class StudentQuizQuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_index: int
    question_text: str
    options_json: list[str]


class QuizQuestionInput(BaseModel):
    id: UUID | None = None
    order_index: int | None = None
    question_text: str = Field(min_length=1)
    options_json: list[str] = Field(min_length=2)
    correct_index: int | None = Field(default=None, ge=0)
    explanation: str = ""


class QuizOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    course_day_id: UUID
    source_material_id: UUID | None
    title: str
    points: int
    status: Literal["needs_review", "ready"]
    questions: list[QuizQuestionOut]
    created_at: datetime
    updated_at: datetime


class QuizUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    points: int | None = Field(default=None, ge=0, le=10000)
    questions: list[QuizQuestionInput]


class StudentQuizSubmitRequest(BaseModel):
    answers: dict[str, int] = Field(default_factory=dict)


class GradedQuestionResult(BaseModel):
    question_id: UUID
    selected_index: int | None
    correct_index: int | None
    is_correct: bool
    points_earned: int = 0
    explanation: str


class StudentQuizSubmitResponse(BaseModel):
    quiz_id: UUID
    total_questions: int
    correct_count: int
    wrong_count: int = 0
    score_percent: int
    points_total: int = 0
    points_earned: int
    results: list[GradedQuestionResult]


class StudentQuizSavedAttemptOut(StudentQuizSubmitResponse):
    answers: dict[str, int] = Field(default_factory=dict)
    was_already_done: bool = False
    submitted_at: datetime | None = None


class StudentQuizOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    points: int
    status: Literal["needs_review", "ready"]
    questions: list[StudentQuizQuestionOut]
    latest_attempt: StudentQuizSavedAttemptOut | None = None
