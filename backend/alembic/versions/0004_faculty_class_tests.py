"""Add locked class tests, starter files, unlock codes, and student attempts.

Revision ID: 0004_faculty_class_tests
Revises: 0003_auth_and_student_progress
Create Date: 2026-12-31
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0004_faculty_class_tests"
down_revision: Union[str, None] = "0003_auth_and_student_progress"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "class_tests",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_day_id", sa.Uuid(), sa.ForeignKey("course_days.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("set_label", sa.String(length=40), nullable=False, server_default="Set A"),
        sa.Column("paper_html", sa.Text(), nullable=False, server_default=""),
        sa.Column("paper_filename", sa.String(length=255), nullable=True),
        sa.Column("duration_minutes", sa.Integer(), nullable=False, server_default="45"),
        sa.Column("core_max_marks", sa.Integer(), nullable=False, server_default="35"),
        sa.Column("stretch_max_marks", sa.Integer(), nullable=False, server_default="15"),
        sa.Column("max_marks", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("pass_marks", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("results_published", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="published"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("status IN ('draft', 'published')", name="ck_class_tests_status"),
    )
    op.create_index("ix_class_tests_course_id", "class_tests", ["course_id"])
    op.create_index("ix_class_tests_course_day_id", "class_tests", ["course_day_id"])
    op.create_index("ix_class_tests_status", "class_tests", ["status"])

    op.create_table(
        "class_test_files",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("test_id", sa.Uuid(), sa.ForeignKey("class_tests.id", ondelete="CASCADE"), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_path", sa.Text(), nullable=False),
        sa.Column("content_type", sa.String(length=140), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_class_test_files_test_id", "class_test_files", ["test_id"])

    op.create_table(
        "class_test_unlock_codes",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("test_id", sa.Uuid(), sa.ForeignKey("class_tests.id", ondelete="CASCADE"), nullable=False),
        sa.Column("code_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_by_id", sa.Uuid(), sa.ForeignKey("staff_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_class_test_unlock_codes_test_id", "class_test_unlock_codes", ["test_id"])

    op.create_table(
        "class_test_attempts",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("test_id", sa.Uuid(), sa.ForeignKey("class_tests.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(length=24), nullable=False, server_default="in_progress"),
        sa.Column("submission_filename", sa.String(length=255), nullable=True),
        sa.Column("submission_path", sa.Text(), nullable=True),
        sa.Column("submission_content_type", sa.String(length=140), nullable=True),
        sa.Column("submission_size_bytes", sa.BigInteger(), nullable=True),
        sa.Column("student_note", sa.Text(), nullable=False, server_default=""),
        sa.Column("core_marks", sa.Integer(), nullable=True),
        sa.Column("stretch_marks", sa.Integer(), nullable=True),
        sa.Column("total_marks", sa.Integer(), nullable=True),
        sa.Column("feedback", sa.Text(), nullable=False, server_default=""),
        sa.Column("graded_by_id", sa.Uuid(), sa.ForeignKey("staff_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("graded_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("test_id", "user_id", name="uq_class_test_attempt_user"),
        sa.CheckConstraint(
            "status IN ('in_progress', 'submitted', 'auto_submitted', 'graded')",
            name="ck_class_test_attempts_status",
        ),
    )
    op.create_index("ix_class_test_attempts_test_id", "class_test_attempts", ["test_id"])
    op.create_index("ix_class_test_attempts_user_id", "class_test_attempts", ["user_id"])
    op.create_index("ix_class_test_attempts_status", "class_test_attempts", ["status"])


def downgrade() -> None:
    op.drop_index("ix_class_test_attempts_status", table_name="class_test_attempts")
    op.drop_index("ix_class_test_attempts_user_id", table_name="class_test_attempts")
    op.drop_index("ix_class_test_attempts_test_id", table_name="class_test_attempts")
    op.drop_table("class_test_attempts")
    op.drop_index("ix_class_test_unlock_codes_test_id", table_name="class_test_unlock_codes")
    op.drop_table("class_test_unlock_codes")
    op.drop_index("ix_class_test_files_test_id", table_name="class_test_files")
    op.drop_table("class_test_files")
    op.drop_index("ix_class_tests_status", table_name="class_tests")
    op.drop_index("ix_class_tests_course_day_id", table_name="class_tests")
    op.drop_index("ix_class_tests_course_id", table_name="class_tests")
    op.drop_table("class_tests")
