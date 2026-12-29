"""Initial schema for courses, days, lessons, quizzes, and materials.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-29
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "courses",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("level", sa.String(length=40), nullable=False, server_default="Basic"),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="draft"),
        sa.Column("total_days", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('draft', 'published')", name="ck_courses_status"),
    )
    op.create_index("ix_courses_slug", "courses", ["slug"], unique=True)
    op.create_index("ix_courses_category", "courses", ["category"])
    op.create_index("ix_courses_status", "courses", ["status"])

    op.create_table(
        "course_days",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column(
            "course_id",
            sa.Uuid(),
            sa.ForeignKey("courses.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("day_number", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="draft"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("course_id", "day_number", name="uq_course_day_number"),
        sa.CheckConstraint("status IN ('draft', 'published')", name="ck_course_days_status"),
        sa.CheckConstraint("day_number >= 1", name="ck_course_days_positive_number"),
    )
    op.create_index("ix_course_days_course_id", "course_days", ["course_id"])
    op.create_index("ix_course_days_status", "course_days", ["status"])

    op.create_table(
        "course_materials",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column(
            "course_id",
            sa.Uuid(),
            sa.ForeignKey("courses.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "course_day_id",
            sa.Uuid(),
            sa.ForeignKey("course_days.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("slot", sa.String(length=20), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_filename", sa.String(length=255), nullable=False, unique=True),
        sa.Column("mime_type", sa.String(length=120), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("parse_status", sa.String(length=24), nullable=False, server_default="uploaded"),
        sa.Column("parse_error", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("slot IN ('handout', 'quiz', 'practice')", name="ck_materials_slot"),
        sa.CheckConstraint(
            "parse_status IN ('uploaded', 'parsed', 'not_applicable', 'failed')",
            name="ck_materials_parse_status",
        ),
    )
    op.create_index("ix_course_materials_course_id", "course_materials", ["course_id"])
    op.create_index("ix_course_materials_course_day_id", "course_materials", ["course_day_id"])
    op.create_index("ix_course_materials_slot", "course_materials", ["slot"])

    op.create_table(
        "lessons",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column(
            "course_day_id",
            sa.Uuid(),
            sa.ForeignKey("course_days.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "source_material_id",
            sa.Uuid(),
            sa.ForeignKey("course_materials.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("order_index", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False, server_default="20"),
        sa.Column("sections_json", json_type, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_lessons_course_day_id", "lessons", ["course_day_id"])

    op.create_table(
        "quizzes",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column(
            "course_day_id",
            sa.Uuid(),
            sa.ForeignKey("course_days.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "source_material_id",
            sa.Uuid(),
            sa.ForeignKey("course_materials.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="needs_review"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('needs_review', 'ready')", name="ck_quizzes_status"),
    )
    op.create_index("ix_quizzes_course_day_id", "quizzes", ["course_day_id"])
    op.create_index("ix_quizzes_status", "quizzes", ["status"])

    op.create_table(
        "quiz_questions",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column(
            "quiz_id",
            sa.Uuid(),
            sa.ForeignKey("quizzes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("order_index", sa.Integer(), nullable=False, default=1),
        sa.Column("question_text", sa.Text(), nullable=False),
        sa.Column("options_json", json_type, nullable=False),
        sa.Column("correct_index", sa.Integer(), nullable=True),
        sa.Column("explanation", sa.Text(), nullable=False, server_default=""),
    )
    op.create_index("ix_quiz_questions_quiz_id", "quiz_questions", ["quiz_id"])


def downgrade() -> None:
    op.drop_index("ix_quiz_questions_quiz_id", table_name="quiz_questions")
    op.drop_table("quiz_questions")
    op.drop_index("ix_quizzes_status", table_name="quizzes")
    op.drop_index("ix_quizzes_course_day_id", table_name="quizzes")
    op.drop_table("quizzes")
    op.drop_index("ix_lessons_course_day_id", table_name="lessons")
    op.drop_table("lessons")
    op.drop_index("ix_course_materials_slot", table_name="course_materials")
    op.drop_index("ix_course_materials_course_day_id", table_name="course_materials")
    op.drop_index("ix_course_materials_course_id", table_name="course_materials")
    op.drop_table("course_materials")
    op.drop_index("ix_course_days_status", table_name="course_days")
    op.drop_index("ix_course_days_course_id", table_name="course_days")
    op.drop_table("course_days")
    op.drop_index("ix_courses_status", table_name="courses")
    op.drop_index("ix_courses_category", table_name="courses")
    op.drop_index("ix_courses_slug", table_name="courses")
    op.drop_table("courses")
