from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ApprovalStatus = Literal["incomplete", "pending", "approved", "rejected", "suspended"]
StaffRole = Literal["content_manager", "program_manager", "admin", "faculty"]


class GoogleLoginRequest(BaseModel):
    credential: str = Field(min_length=20)


class SendOtpRequest(BaseModel):
    whatsapp_number: str = Field(min_length=10, max_length=20)


class SendOtpResponse(BaseModel):
    phone_number: str
    resend_after_seconds: int
    expires_in_minutes: int
    message: str
    dev_otp: str | None = None


class VerifyOtpRequest(BaseModel):
    whatsapp_number: str = Field(min_length=10, max_length=20)
    otp_code: str = Field(min_length=6, max_length=6)


class VerifyOtpResponse(BaseModel):
    phone_number: str
    verified: bool
    message: str


class CompleteProfileRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    whatsapp_number: str | None = Field(default=None, max_length=20)
    occupation: str | None = Field(default=None, max_length=80)
    college: str | None = Field(default=None, max_length=180)
    city: str | None = Field(default=None, max_length=100)
    whatsapp_opt_in: bool = True


class StudentProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    occupation: str | None = Field(default=None, min_length=2, max_length=80)
    college: str | None = Field(default=None, max_length=180)
    city: str | None = Field(default=None, max_length=100)
    whatsapp_opt_in: bool | None = None


class StudentMeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    avatar_url: str | None = None
    whatsapp_number: str | None = None
    whatsapp_verified: bool = False
    whatsapp_opt_in: bool = True
    occupation: str | None = None
    college: str | None = None
    city: str | None = None
    profile_completed: bool
    approval_status: ApprovalStatus
    rejection_reason: str | None = None
    points: int = 0
    streak: int = 0
    completed_lesson_ids: list[str] = Field(default_factory=list)
    completed_quiz_ids: list[str] = Field(default_factory=list)
    created_at: datetime


class StaffLoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=4, max_length=200)
    expected_role: StaffRole | None = None


class StaffMeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    role: StaffRole
    is_active: bool
    last_login_at: datetime | None = None


class PMStudentRowOut(BaseModel):
    id: UUID
    email: str
    full_name: str
    avatar_url: str | None = None
    whatsapp_number: str | None = None
    whatsapp_verified: bool
    occupation: str | None = None
    college: str | None = None
    city: str | None = None
    profile_completed: bool
    approval_status: ApprovalStatus
    rejection_reason: str | None = None
    approved_at: datetime | None = None
    approved_by_name: str | None = None
    points: int = 0
    streak: int = 0
    completed_count: int = 0
    created_at: datetime


class PMStudentCountsOut(BaseModel):
    all: int = 0
    pending: int = 0
    approved: int = 0
    rejected: int = 0
    suspended: int = 0


class PMStudentListResponse(BaseModel):
    counts: PMStudentCountsOut
    students: list[PMStudentRowOut]
    total: int = 0
    page: int = 1
    page_size: int = 10
    total_pages: int = 1


class PMCourseReportOut(BaseModel):
    id: UUID
    slug: str
    title: str
    category: str
    level: str
    status: Literal["draft", "published"]
    total_days: int
    published_days: int
    total_lessons: int
    total_quizzes: int
    active_students: int
    lesson_completions: int
    quiz_attempts: int
    avg_progress_percent: int
    avg_quiz_score_percent: int


class PMOverviewOut(BaseModel):
    counts: PMStudentCountsOut
    active_this_week: int
    published_courses: int
    total_courses: int
    pending_preview: list[PMStudentRowOut]
    courses: list[PMCourseReportOut]


class RejectStudentRequest(BaseModel):
    reason: str = Field(default="", max_length=500)


class BulkApproveRequest(BaseModel):
    user_ids: list[UUID] = Field(min_length=1, max_length=200)


class LessonCompleteResponse(BaseModel):
    lesson_id: UUID
    already_completed: bool
    points_awarded: int
    total_points: int
    streak: int


class ActivityItemOut(BaseModel):
    id: str
    type: Literal["lesson", "quiz"]
    title: str
    course_title: str
    chapter_label: str
    points: int
    score_percent: int | None = None
    created_at: datetime


class DailyPointOut(BaseModel):
    day: str
    date_label: str = ""
    points: int
    lessons: int = 0
    quizzes: int = 0


class StudentActivityOut(BaseModel):
    range: Literal["weekly", "monthly", "90d", "all"] = "weekly"
    total_points: int
    period_points: int = 0
    active_days: int = 0
    total_days: int = 7
    best_label: str = ""
    best_points: int = 0
    avg_points: int = 0
    streak: int
    completed_count: int
    weekly_points: list[DailyPointOut]
    items: list[ActivityItemOut]


class LeaderboardRowOut(BaseModel):
    rank: int
    user_id: UUID
    full_name: str
    college: str | None = None
    city: str | None = None
    avatar_url: str | None = None
    points: int
    streak: int
    is_current_user: bool
