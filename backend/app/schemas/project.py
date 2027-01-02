from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ProjectStatus = Literal["draft", "published"]
SubmissionStatus = Literal["submitted", "revisions_required", "approved"]
ReviewDecision = Literal["revisions_required", "approved"]


class ProjectFileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    original_filename: str
    content_type: str
    file_size_bytes: int
    download_url: str


class ProjectCourseOptionOut(BaseModel):
    id: UUID
    slug: str
    title: str
    category: str = ""
    project_count: int = 0


# ── Content Manager ──────────────────────────────────────────────────────────


class ProjectCreateRequest(BaseModel):
    course_id: UUID
    title: str = Field(..., min_length=2, max_length=240)
    description: str = Field(default="", max_length=1500)
    brief_html: str = Field(default="", max_length=200_000)
    due_date: datetime | None = None
    status: ProjectStatus = "published"
    order_index: int = Field(default=1, ge=1, le=999)


class ProjectUpdateRequest(BaseModel):
    course_id: UUID | None = None
    title: str | None = Field(default=None, min_length=2, max_length=240)
    description: str | None = Field(default=None, max_length=1500)
    brief_html: str | None = Field(default=None, max_length=200_000)
    due_date: datetime | None = None
    clear_due_date: bool = False
    status: ProjectStatus | None = None
    order_index: int | None = Field(default=None, ge=1, le=999)


class ProjectAdminOut(BaseModel):
    id: UUID
    course_id: UUID
    course_title: str
    title: str
    description: str
    brief_html: str
    brief_filename: str | None = None
    due_date: datetime | None = None
    status: ProjectStatus
    order_index: int
    starter_files: list[ProjectFileOut] = Field(default_factory=list)
    submitted_count: int = 0
    revisions_count: int = 0
    approved_count: int = 0
    created_at: datetime
    updated_at: datetime


# ── Student ──────────────────────────────────────────────────────────────────


class StudentSubmissionOut(BaseModel):
    id: UUID
    project_id: UUID
    submission_filename: str
    submission_content_type: str
    submission_size_bytes: int
    student_note: str
    status: SubmissionStatus
    feedback: str
    submitted_at: datetime
    reviewed_at: datetime | None = None
    download_url: str


class StudentProjectCardOut(BaseModel):
    id: UUID
    course_id: UUID
    course_slug: str
    course_title: str
    course_category: str = ""
    title: str
    description: str
    brief_filename: str | None = None
    due_date: datetime | None = None
    order_index: int
    files_count: int
    submission_status: Literal["not_started", "submitted", "revisions_required", "approved"]
    has_feedback: bool = False


class StudentProjectsListOut(BaseModel):
    courses: list[ProjectCourseOptionOut]
    projects: list[StudentProjectCardOut]


class StudentProjectDetailOut(BaseModel):
    id: UUID
    course_id: UUID
    course_slug: str
    course_title: str
    course_category: str = ""
    title: str
    description: str
    brief_html: str
    brief_filename: str | None = None
    due_date: datetime | None = None
    order_index: int
    starter_files: list[ProjectFileOut] = Field(default_factory=list)
    submission: StudentSubmissionOut | None = None


# ── Faculty ──────────────────────────────────────────────────────────────────


class FacultyProjectOptionOut(BaseModel):
    id: UUID
    course_id: UUID
    title: str


class FacultySubmissionRowOut(BaseModel):
    id: UUID
    project_id: UUID
    project_title: str
    course_id: UUID
    course_title: str
    user_id: UUID
    student_name: str
    student_email: str
    student_avatar_url: str | None = None
    submission_filename: str
    submission_size_bytes: int
    student_note: str
    status: SubmissionStatus
    feedback: str
    submitted_at: datetime
    reviewed_at: datetime | None = None
    reviewed_by_name: str | None = None
    download_url: str


class FacultyProjectsCountsOut(BaseModel):
    total: int = 0
    submitted: int = 0
    revisions_required: int = 0
    approved: int = 0


class FacultyProjectsResponseOut(BaseModel):
    courses: list[ProjectCourseOptionOut]
    projects: list[FacultyProjectOptionOut]
    counts: FacultyProjectsCountsOut
    submissions: list[FacultySubmissionRowOut]


class FacultyReviewRequest(BaseModel):
    status: ReviewDecision
    feedback: str = Field(default="", max_length=3000)
