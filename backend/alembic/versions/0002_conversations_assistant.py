"""Create durable conversations/messages and bounded assistant usage."""

from alembic import op
import sqlalchemy as sa

revision = "0002_conversations_assistant"
down_revision = "0001_accounts_trips_itinerary"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "yatramind_conversations",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("owner_id", sa.String(length=255), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["owner_id"], ["yatramind_users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_yatramind_conversations_owner_id", "yatramind_conversations", ["owner_id"], unique=False)
    op.create_index("ix_yatramind_conversations_owner_updated", "yatramind_conversations", ["owner_id", "updated_at"], unique=False)
    op.create_table(
        "yatramind_conversation_messages",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("conversation_id", sa.String(length=36), nullable=False),
        sa.Column("turn_id", sa.String(length=36), nullable=False),
        sa.Column("role", sa.String(length=12), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["conversation_id"], ["yatramind_conversations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("conversation_id", "turn_id", "role", name="uq_yatramind_message_turn_role"),
    )
    op.create_index("ix_yatramind_messages_conversation_created", "yatramind_conversation_messages", ["conversation_id", "created_at"], unique=False)
    op.create_table(
        "yatramind_assistant_daily_usage",
        sa.Column("owner_id", sa.String(length=255), nullable=False),
        sa.Column("usage_date", sa.Date(), nullable=False),
        sa.Column("request_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["owner_id"], ["yatramind_users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("owner_id", "usage_date"),
    )


def downgrade() -> None:
    op.drop_table("yatramind_assistant_daily_usage")
    op.drop_index("ix_yatramind_messages_conversation_created", table_name="yatramind_conversation_messages")
    op.drop_table("yatramind_conversation_messages")
    op.drop_index("ix_yatramind_conversations_owner_updated", table_name="yatramind_conversations")
    op.drop_index("ix_yatramind_conversations_owner_id", table_name="yatramind_conversations")
    op.drop_table("yatramind_conversations")
