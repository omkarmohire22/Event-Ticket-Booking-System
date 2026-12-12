"""Add event detail fields and booking idempotency keys.

Revision ID: 4f6d2a9c1b73
Revises: e9df62388110
Create Date: 2026-12-12
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "4f6d2a9c1b73"
down_revision: Union[str, Sequence[str], None] = "e9df62388110"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("events", sa.Column("description", sa.Text(), nullable=True))
    op.add_column(
        "events",
        sa.Column("banner_image_url", sa.String(length=2048), nullable=True),
    )
    op.add_column(
        "events",
        sa.Column("organizer_name", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "events",
        sa.Column("organizer_contact", sa.String(length=320), nullable=True),
    )
    op.add_column("events", sa.Column("policies", sa.Text(), nullable=True))
    op.add_column(
        "bookings",
        sa.Column("idempotency_key", sa.String(length=128), nullable=True),
    )
    op.create_unique_constraint(
        "uq_bookings_user_idempotency_key",
        "bookings",
        ["user_id", "idempotency_key"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_bookings_user_idempotency_key",
        "bookings",
        type_="unique",
    )
    op.drop_column("bookings", "idempotency_key")
    op.drop_column("events", "policies")
    op.drop_column("events", "organizer_contact")
    op.drop_column("events", "organizer_name")
    op.drop_column("events", "banner_image_url")
    op.drop_column("events", "description")
