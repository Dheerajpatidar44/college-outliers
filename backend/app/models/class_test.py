from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    BigInteger,
    Boolean,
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
    from app.models.course import Course, CourseDay


class ClassTest(TimestampMixin, Base):
    __tablename__ = "class_tests"
    __table_args__ = (
        CheckConstraint("status IN ('draft', 'published')", name="ck_class_tests_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    course_day_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("course_days.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    set_label: Mapped[str] = mapped_column(String(40), nullable=False, default="Set A")
    paper_html: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    paper_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)

    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=45)
    core_max_marks: Mapped[int] = mapped_column(Integer, nullable=False, default=35)
    stretch_max_marks: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    max_marks: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    pass_marks: Mapped[int] = mapped_column(Integer, nullable=False, default=30)

    results_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="published", index=True)

    course: Mapped[Course] = relationship()
    day: Mapped[CourseDay] = relationship()
    starter_files: Mapped[list[ClassTestFile]] = relationship(
        back_populates="test",
        cascade="all, delete-orphan",
        order_by="ClassTestFile.created_at",
    )
    unlock_codes: Mapped[list[ClassTestUnlockCode]] = relationship(
        back_populates="test",
        cascade="all, delete-orphan",
        order_by="ClassTestUnlockCode.created_at.desc()",
    )
    attempts: Mapped[list[ClassTestAttempt]] = relationship(
        back_populates="test",
        cascade="all, delete-orphan",
    )


class ClassTestFile(Base):
    __tablename__ = "class_test_files"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    test_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("class_tests.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_path: Mapped[str] = mapped_column(Text, nullable=False)
    content_type: Mapped[str] = mapped_column(String(140), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    test: Mapped[ClassTest] = relationship(back_populates="starter_files")


class ClassTestUnlockCode(Base):
    __tablename__ = "class_test_unlock_codes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    test_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("class_tests.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_by_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("staff_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    test: Mapped[ClassTest] = relationship(back_populates="unlock_codes")


class ClassTestAttempt(TimestampMixin, Base):
    __tablename__ = "class_test_attempts"
    __table_args__ = (
        UniqueConstraint("test_id", "user_id", name="uq_class_test_attempt_user"),
        CheckConstraint(
            "status IN ('in_progress', 'submitted', 'auto_submitted', 'graded')",
            name="ck_class_test_attempts_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    test_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("class_tests.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="in_progress", index=True)

    submission_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    submission_path: Mapped[str | None] = mapped_column(Text, nullable=True)
    submission_content_type: Mapped[str | None] = mapped_column(String(140), nullable=True)
    submission_size_bytes: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    student_note: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")

    core_marks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    stretch_marks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_marks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    feedback: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    graded_by_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("staff_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    graded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    test: Mapped[ClassTest] = relationship(back_populates="attempts")
    student: Mapped[User] = relationship()
    graded_by: Mapped[StaffUser | None] = relationship()
