"""Add demo-first market catalogues and owner-scoped saved places."""

from alembic import op
import sqlalchemy as sa

revision = "0003_market_explorer"
down_revision = "0002_conversations_assistant"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "yatramind_market_businesses",
        sa.Column("id", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=180), nullable=False),
        sa.Column("business_type", sa.String(length=24), nullable=False),
        sa.Column("category", sa.String(length=48), nullable=False),
        sa.Column("price_level", sa.String(length=32), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("destination", sa.String(length=120), nullable=False),
        sa.Column("address", sa.String(length=320), nullable=True),
        sa.Column("area", sa.String(length=140), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column("longitude", sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column("website", sa.String(length=500), nullable=True),
        sa.Column("opening_hours", sa.Text(), nullable=True),
        sa.Column("rating", sa.Numeric(precision=2, scale=1), nullable=True),
        sa.Column("tags", sa.JSON(), nullable=False),
        sa.Column("image_url", sa.String(length=700), nullable=True),
        sa.Column("data_status", sa.String(length=24), nullable=False),
        sa.Column("source", sa.String(length=240), nullable=False),
        sa.Column("last_updated", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_yatramind_market_destination_type", "yatramind_market_businesses", ["destination", "business_type", "category"])
    op.create_index("ix_yatramind_market_status", "yatramind_market_businesses", ["data_status", "business_type"])

    op.create_table(
        "yatramind_market_menu_items",
        sa.Column("id", sa.String(length=100), nullable=False),
        sa.Column("business_id", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=180), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("dietary_type", sa.String(length=24), nullable=False),
        sa.Column("price", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("availability", sa.String(length=20), nullable=False),
        sa.Column("comparison_key", sa.String(length=80), nullable=True),
        sa.Column("data_status", sa.String(length=24), nullable=False),
        sa.Column("last_updated", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["business_id"], ["yatramind_market_businesses.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("business_id", "name", name="uq_yatramind_market_menu_name"),
    )
    op.create_index("ix_yatramind_market_menu_business_category", "yatramind_market_menu_items", ["business_id", "category"])
    op.create_index("ix_yatramind_market_menu_comparison", "yatramind_market_menu_items", ["comparison_key"])

    op.create_table(
        "yatramind_market_products",
        sa.Column("id", sa.String(length=100), nullable=False),
        sa.Column("business_id", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=180), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=False),
        sa.Column("category", sa.String(length=48), nullable=False),
        sa.Column("price", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("availability", sa.String(length=20), nullable=False),
        sa.Column("comparison_key", sa.String(length=80), nullable=True),
        sa.Column("data_status", sa.String(length=24), nullable=False),
        sa.Column("last_updated", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["business_id"], ["yatramind_market_businesses.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("business_id", "name", name="uq_yatramind_market_product_name"),
    )
    op.create_index("ix_yatramind_market_product_business_category", "yatramind_market_products", ["business_id", "category"])
    op.create_index("ix_yatramind_market_product_comparison", "yatramind_market_products", ["comparison_key"])

    op.create_table(
        "yatramind_saved_places",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=255), nullable=False),
        sa.Column("business_id", sa.String(length=80), nullable=False),
        sa.Column("trip_id", sa.String(length=36), nullable=True),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["yatramind_users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["business_id"], ["yatramind_market_businesses.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["trip_id"], ["yatramind_trips.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_yatramind_saved_places_owner_saved", "yatramind_saved_places", ["user_id", "saved_at"])
    op.create_index("ix_yatramind_saved_places_owner_trip", "yatramind_saved_places", ["user_id", "trip_id"])

    op.create_table(
        "yatramind_market_seed_records",
        sa.Column("seed_key", sa.String(length=80), nullable=False),
        sa.Column("applied_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("seed_key"),
    )


def downgrade() -> None:
    op.drop_table("yatramind_market_seed_records")
    op.drop_index("ix_yatramind_saved_places_owner_trip", table_name="yatramind_saved_places")
    op.drop_index("ix_yatramind_saved_places_owner_saved", table_name="yatramind_saved_places")
    op.drop_table("yatramind_saved_places")
    op.drop_index("ix_yatramind_market_product_comparison", table_name="yatramind_market_products")
    op.drop_index("ix_yatramind_market_product_business_category", table_name="yatramind_market_products")
    op.drop_table("yatramind_market_products")
    op.drop_index("ix_yatramind_market_menu_comparison", table_name="yatramind_market_menu_items")
    op.drop_index("ix_yatramind_market_menu_business_category", table_name="yatramind_market_menu_items")
    op.drop_table("yatramind_market_menu_items")
    op.drop_index("ix_yatramind_market_status", table_name="yatramind_market_businesses")
    op.drop_index("ix_yatramind_market_destination_type", table_name="yatramind_market_businesses")
    op.drop_table("yatramind_market_businesses")
