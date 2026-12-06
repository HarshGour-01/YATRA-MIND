"""Create account-owned trips and itinerary records.

Revision ID: 0001_accounts_trips_itinerary
Revises:
Create Date: 2026-11-13
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0001_accounts_trips_itinerary"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "yatramind_users",
        sa.Column("id", sa.String(length=255), primary_key=True),
        sa.Column("provider", sa.String(length=32), nullable=False),
        sa.Column("display_name", sa.String(length=200), nullable=True),
        sa.Column("email", sa.String(length=320), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_yatramind_users_email", "yatramind_users", ["email"])
    op.create_table(
        "yatramind_trips",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("owner_id", sa.String(length=255), sa.ForeignKey("yatramind_users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("departure_city", sa.String(length=120), nullable=True),
        sa.Column("destination", sa.String(length=160), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=True),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column("traveller_count", sa.Integer(), nullable=False),
        sa.Column("children_count", sa.Integer(), nullable=False),
        sa.Column("room_count", sa.Integer(), nullable=False),
        sa.Column("travel_type", sa.String(length=24), nullable=False),
        sa.Column("total_group_budget", sa.Numeric(14, 2), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("interests", sa.JSON(), nullable=False),
        sa.Column("preferences", sa.JSON(), nullable=False),
        sa.Column("budget_categories", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("archived", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_yatramind_trips_owner_id", "yatramind_trips", ["owner_id"])
    op.create_index("ix_yatramind_trips_owner_status_updated", "yatramind_trips", ["owner_id", "status", "updated_at"])
    op.create_table(
        "yatramind_itinerary_items",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("trip_id", sa.String(length=36), sa.ForeignKey("yatramind_trips.id", ondelete="CASCADE"), nullable=False),
        sa.Column("day_number", sa.Integer(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("time_label", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("location", sa.String(length=240), nullable=True),
        sa.Column("category", sa.String(length=48), nullable=False),
        sa.Column("estimated_cost", sa.Numeric(12, 2), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_yatramind_itinerary_items_trip_id", "yatramind_itinerary_items", ["trip_id"])
    op.create_index("ix_yatramind_itinerary_trip_day_order", "yatramind_itinerary_items", ["trip_id", "day_number", "sort_order"])


def downgrade() -> None:
    op.drop_index("ix_yatramind_itinerary_trip_day_order", table_name="yatramind_itinerary_items")
    op.drop_index("ix_yatramind_itinerary_items_trip_id", table_name="yatramind_itinerary_items")
    op.drop_table("yatramind_itinerary_items")
    op.drop_index("ix_yatramind_trips_owner_status_updated", table_name="yatramind_trips")
    op.drop_index("ix_yatramind_trips_owner_id", table_name="yatramind_trips")
    op.drop_table("yatramind_trips")
    op.drop_index("ix_yatramind_users_email", table_name="yatramind_users")
    op.drop_table("yatramind_users")
