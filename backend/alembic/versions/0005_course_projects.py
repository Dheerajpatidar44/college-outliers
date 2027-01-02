"""Add course projects, starter files, and student project submissions.

Revision ID: 0005_course_projects
Revises: 0004_faculty_class_tests
Create Date: 2027-01-02
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0005_course_projects"
down_revision: Union[str, None] = "0004_faculty_class_tests"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "course_projects",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("brief_html", sa.Text(), nullable=False, server_default=""),
        sa.Column("brief_filename", sa.String(length=255), nullable=True),
        sa.Column("due_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="published"),
        sa.Column("order_index", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('draft', 'published')", name="ck_course_projects_status"),
    )
    op.create_index("ix_course_projects_course_id", "course_projects", ["course_id"])
    op.create_index("ix_course_projects_status", "course_projects", ["status"])

    op.create_table(
        "project_files",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("project_id", sa.Uuid(), sa.ForeignKey("course_projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_path", sa.Text(), nullable=False),
        sa.Column("content_type", sa.String(length=140), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_project_files_project_id", "project_files", ["project_id"])

    op.create_table(
        "project_submissions",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("project_id", sa.Uuid(), sa.ForeignKey("course_projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("submission_filename", sa.String(length=255), nullable=False),
        sa.Column("submission_path", sa.Text(), nullable=False),
        sa.Column("submission_content_type", sa.String(length=140), nullable=False),
        sa.Column("submission_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("student_note", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", sa.String(length=24), nullable=False, server_default="submitted"),
        sa.Column("feedback", sa.Text(), nullable=False, server_default=""),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reviewed_by_id", sa.Uuid(), sa.ForeignKey("staff_users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("project_id", "user_id", name="uq_project_submission_user"),
        sa.CheckConstraint(
            "status IN ('submitted', 'revisions_required', 'approved')",
            name="ck_project_submissions_status",
        ),
    )
    op.create_index("ix_project_submissions_project_id", "project_submissions", ["project_id"])
    op.create_index("ix_project_submissions_user_id", "project_submissions", ["user_id"])
    op.create_index("ix_project_submissions_status", "project_submissions", ["status"])


def downgrade() -> None:
    op.drop_index("ix_project_submissions_status", table_name="project_submissions")
    op.drop_index("ix_project_submissions_user_id", table_name="project_submissions")
    op.drop_index("ix_project_submissions_project_id", table_name="project_submissions")
    op.drop_table("project_submissions")
    op.drop_index("ix_project_files_project_id", table_name="project_files")
    op.drop_table("project_files")
    op.drop_index("ix_course_projects_status", table_name="course_projects")
    op.drop_index("ix_course_projects_course_id", table_name="course_projects")
    op.drop_table("course_projects")
