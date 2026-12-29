from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.content import Lesson, Quiz
    from app.models.material import CourseMaterial


class Course(TimestampMixin, Base):
    __tablename__ = "courses"
    __table_args__ = (
        CheckConstraint("status IN ('draft', 'published')", name="ck_courses_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    level: Mapped[str] = mapped_column(String(40), nullable=False, default="Basic")
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="draft")
    total_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    days: Mapped[list[CourseDay]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseDay.day_number",
    )
    materials: Mapped[list[CourseMaterial]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseMaterial.created_at.desc()",
    )


class CourseDay(TimestampMixin, Base):
    __tablename__ = "course_days"
    __table_args__ = (
        UniqueConstraint("course_id", "day_number", name="uq_course_day_number"),
        CheckConstraint("status IN ('draft', 'published')", name="ck_course_days_status"),
        CheckConstraint("day_number >= 1", name="ck_course_days_positive_number"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    day_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="draft")

    course: Mapped[Course] = relationship(back_populates="days")
    lessons: Mapped[list[Lesson]] = relationship(
        back_populates="day",
        cascade="all, delete-orphan",
        order_by="Lesson.order_index",
    )
    quizzes: Mapped[list[Quiz]] = relationship(
        back_populates="day",
        cascade="all, delete-orphan",
        order_by="Quiz.created_at",
    )
    materials: Mapped[list[CourseMaterial]] = relationship(
        back_populates="day",
        order_by="CourseMaterial.created_at.desc()",
    )
