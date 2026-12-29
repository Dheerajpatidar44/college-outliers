"""Add content_html column to lessons for exact formatted reading.

Revision ID: 0002_add_lesson_content_html
Revises: 0001_initial_schema
Create Date: 2026-12-29
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002_add_lesson_content_html"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "lessons",
        sa.Column("content_html", sa.Text(), nullable=False, server_default=""),
    )


def downgrade() -> None:
    op.drop_column("lessons", "content_html")
