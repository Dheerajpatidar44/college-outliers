from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, utcnow

if TYPE_CHECKING:
    from app.models.course import Course, CourseDay


class CourseMaterial(Base):
    __tablename__ = "course_materials"
    __table_args__ = (
        CheckConstraint("slot IN ('handout', 'quiz', 'practice')", name="ck_materials_slot"),
        CheckConstraint(
            "parse_status IN ('uploaded', 'parsed', 'not_applicable', 'failed')",
            name="ck_materials_parse_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("courses.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    course_day_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("course_days.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    slot: Mapped[str] = mapped_column(String(20), index=True, nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    parse_status: Mapped[str] = mapped_column(String(24), nullable=False, default="uploaded")
    parse_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utcnow,
        nullable=False,
    )

    course: Mapped[Course] = relationship(back_populates="materials")
    day: Mapped[CourseDay | None] = relationship(back_populates="materials")
