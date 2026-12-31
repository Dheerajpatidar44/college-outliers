from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ClassTestStatus = Literal["draft", "published"]
AttemptStatus = Literal["in_progress", "submitted", "auto_submitted", "graded"]


class ClassTestFileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    test_id: UUID
    original_filename: str
    content_type: str
    file_size_bytes: int
    download_url: str


class ClassTestCreate(BaseModel):
    title: str = Field(min_length=2, max_length=240)
    set_label: str = Field(default="Set A", min_length=1, max_length=40)
    duration_minutes: int = Field(default=45, ge=5, le=240)
    core_max_marks: int = Field(default=35, ge=0, le=500)
    stretch_max_marks: int = Field(default=15, ge=0, le=500)
    pass_marks: int = Field(default=30, ge=0, le=1000)
    status: ClassTestStatus = "published"


class ClassTestUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=240)
    set_label: str | None = Field(default=None, min_length=1, max_length=40)
    paper_html: str | None = None
    duration_minutes: int | None = Field(default=None, ge=5, le=240)
    core_max_marks: int | None = Field(default=None, ge=0, le=500)
    stretch_max_marks: int | None = Field(default=None, ge=0, le=500)
    pass_marks: int | None = Field(default=None, ge=0, le=1000)
    status: ClassTestStatus | None = None
    results_published: bool | None = None


class ClassTestOut(BaseModel):
    id: UUID
    course_id: UUID
    course_day_id: UUID
    day_number: int = 0
    course_title: str = ""
    title: str
    set_label: str
    paper_html: str
    paper_filename: str | None = None
    duration_minutes: int
    core_max_marks: int
    stretch_max_marks: int
    max_marks: int
    pass_marks: int
    results_published: bool
    status: ClassTestStatus
    starter_files: list[ClassTestFileOut] = Field(default_factory=list)
    active_code_expires_at: datetime | None = None
    unlocked_count: int = 0
    in_progress_count: int = 0
    submitted_count: int = 0
    graded_count: int = 0
    created_at: datetime
    updated_at: datetime


class GenerateUnlockCodeRequest(BaseModel):
    valid_minutes: int = Field(default=5, ge=1, le=60)


class GenerateUnlockCodeResponse(BaseModel):
    test_id: UUID
    code: str
    valid_minutes: int
    expires_at: datetime


class StudentTestUnlockRequest(BaseModel):
    code: str = Field(min_length=4, max_length=12)


class StudentTestSummaryOut(BaseModel):
    """Safe locked metadata returned in course listing — ZERO paper/file leakage."""
    id: UUID
    course_day_id: UUID
    title: str
    set_label: str
    duration_minutes: int
    core_max_marks: int
    stretch_max_marks: int
    max_marks: int
    pass_marks: int
    results_published: bool
    is_unlocked: bool
    attempt_status: AttemptStatus | None = None
    started_at: datetime | None = None
    ends_at: datetime | None = None
    submitted_at: datetime | None = None
    submission_filename: str | None = None
    # Marks/feedback ONLY populated when results_published == True AND status == "graded"
    core_marks: int | None = None
    stretch_marks: int | None = None
    total_marks: int | None = None
    percent: int | None = None
    grade: str | None = None
    passed: bool | None = None
    feedback: str | None = None


class StudentPublishedTestResultOut(BaseModel):
    attempt_id: UUID
    test_id: UUID
    course_slug: str
    course_title: str
    day_number: int
    title: str
    set_label: str
    core_marks: int
    core_max_marks: int
    stretch_marks: int
    stretch_max_marks: int
    total_marks: int
    max_marks: int
    pass_marks: int
    percent: int
    grade: str
    passed: bool
    feedback: str = ""
    graded_at: datetime | None = None


class StudentTestDetailOut(StudentTestSummaryOut):
    """Full paper + starter files returned ONLY when student has unlocked this test."""
    paper_html: str = ""
    starter_files: list[ClassTestFileOut] = Field(default_factory=list)
    server_now: datetime


class FacultyAttemptRowOut(BaseModel):
    id: UUID
    test_id: UUID
    user_id: UUID
    student_name: str
    student_email: str
    student_avatar_url: str | None = None
    whatsapp_number: str | None = None
    status: AttemptStatus
    started_at: datetime
    ends_at: datetime
    submitted_at: datetime | None = None
    submission_filename: str | None = None
    submission_size_bytes: int | None = None
    submission_download_url: str | None = None
    student_note: str = ""
    core_marks: int | None = None
    stretch_marks: int | None = None
    total_marks: int | None = None
    percent: int | None = None
    grade: str | None = None
    passed: bool | None = None
    feedback: str = ""
    graded_at: datetime | None = None


class GradeAttemptRequest(BaseModel):
    core_marks: int = Field(ge=0, le=500)
    stretch_marks: int = Field(ge=0, le=500)
    feedback: str = Field(default="", max_length=2000)


class FacultyOverviewOut(BaseModel):
    total_tests: int = 0
    active_codes_count: int = 0
    total_submissions: int = 0
    pending_grading: int = 0
    graded_count: int = 0
    total_students: int = 0
    tests: list[ClassTestOut] = Field(default_factory=list)
    pending_preview: list[FacultyAttemptRowOut] = Field(default_factory=list)


class FacultyStudentScoreRowOut(BaseModel):
    user_id: UUID
    full_name: str
    email: str
    avatar_url: str | None = None
    whatsapp_number: str | None = None
    lessons_done: int = 0
    total_lessons: int = 0
    quiz_points: int = 0
    total_points: int = 0
    streak: int = 0
    test_scores: dict[str, int | None] = Field(default_factory=dict)


class FacultyStudentScoresResponse(BaseModel):
    tests: list[dict[str, str]] = Field(default_factory=list)
    students: list[FacultyStudentScoreRowOut] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 10
    total_pages: int = 1
