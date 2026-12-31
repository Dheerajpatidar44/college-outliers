from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.class_test import StudentTestSummaryOut
from app.schemas.content import LessonOut, QuizOut, StudentQuizOut
from app.schemas.material import MaterialOut

CourseStatus = Literal["draft", "published"]


class CourseCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=60)
    level: str = Field(default="Basic", min_length=2, max_length=40)
    description: str = Field(min_length=5, max_length=2000)
    status: CourseStatus = "draft"
    total_days: int = Field(default=0, ge=0, le=60)


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    level: str | None = Field(default=None, min_length=2, max_length=40)
    description: str | None = Field(default=None, min_length=5, max_length=2000)
    status: CourseStatus | None = None
    total_days: int | None = Field(default=None, ge=0, le=60)


class CourseSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    title: str
    category: str
    level: str
    description: str
    status: CourseStatus
    total_days: int
    days_count: int = 0
    published_days_count: int = 0
    lessons_count: int = 0
    quizzes_count: int = 0
    materials_count: int = 0
    created_at: datetime
    updated_at: datetime


class CourseDayCreate(BaseModel):
    day_number: int = Field(ge=1, le=90)
    title: str = Field(min_length=1, max_length=240)
    status: CourseStatus = "draft"


class CourseDayUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    status: CourseStatus | None = None


class CourseDayDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    course_id: UUID
    day_number: int
    title: str
    status: CourseStatus
    lessons: list[LessonOut]
    quizzes: list[QuizOut]
    materials: list[MaterialOut]
    created_at: datetime
    updated_at: datetime


class CourseDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    title: str
    category: str
    level: str
    description: str
    status: CourseStatus
    total_days: int
    days: list[CourseDayDetailOut]
    materials: list[MaterialOut]
    created_at: datetime
    updated_at: datetime


class StudentCourseCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    title: str
    category: str
    level: str
    description: str
    published_days_count: int = 0


class StudentDayOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    day_number: int
    title: str
    lessons: list[LessonOut]
    quizzes: list[StudentQuizOut]
    materials: list[MaterialOut]
    class_tests: list[StudentTestSummaryOut] = Field(default_factory=list)


class StudentCourseDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    title: str
    category: str
    level: str
    description: str
    days: list[StudentDayOut]
