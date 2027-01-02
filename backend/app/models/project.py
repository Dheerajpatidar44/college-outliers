from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, utcnow

if TYPE_CHECKING:
    from app.models.auth import StaffUser, User
    from app.models.course import Course


class CourseProject(TimestampMixin, Base):
    __tablename__ = "course_projects"
    __table_args__ = (
        CheckConstraint("status IN ('draft', 'published')", name="ck_course_projects_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    brief_html: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    brief_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="published", index=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    course: Mapped[Course] = relationship()
    starter_files: Mapped[list[ProjectFile]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectFile.created_at",
    )
    submissions: Mapped[list[ProjectSubmission]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
    )


class ProjectFile(Base):
    __tablename__ = "project_files"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("course_projects.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_path: Mapped[str] = mapped_column(Text, nullable=False)
    content_type: Mapped[str] = mapped_column(String(140), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    project: Mapped[CourseProject] = relationship(back_populates="starter_files")


class ProjectSubmission(TimestampMixin, Base):
    __tablename__ = "project_submissions"
    __table_args__ = (
        UniqueConstraint("project_id", "user_id", name="uq_project_submission_user"),
        CheckConstraint(
            "status IN ('submitted', 'revisions_required', 'approved')",
            name="ck_project_submissions_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("course_projects.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    submission_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    submission_path: Mapped[str] = mapped_column(Text, nullable=False)
    submission_content_type: Mapped[str] = mapped_column(String(140), nullable=False)
    submission_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    student_note: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")

    status: Mapped[str] = mapped_column(
        String(24), nullable=False, default="submitted", index=True
    )
    feedback: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    reviewed_by_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("staff_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    project: Mapped[CourseProject] = relationship(back_populates="submissions")
    student: Mapped[User] = relationship()
    reviewed_by: Mapped[StaffUser | None] = relationship()
