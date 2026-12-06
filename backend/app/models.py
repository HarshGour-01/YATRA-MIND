from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, JSON, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "yatramind_users"

    id: Mapped[str] = mapped_column(String(255), primary_key=True)
    provider: Mapped[str] = mapped_column(String(32), nullable=False, default="manus")
    display_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    trips: Mapped[list["Trip"]] = relationship(back_populates="owner", cascade="all, delete-orphan", passive_deletes=True)
    conversations: Mapped[list["Conversation"]] = relationship(back_populates="owner", cascade="all, delete-orphan", passive_deletes=True)
    saved_places: Mapped[list["SavedPlace"]] = relationship(back_populates="owner", cascade="all, delete-orphan", passive_deletes=True)


class Trip(Base):
    __tablename__ = "yatramind_trips"
    __table_args__ = (Index("ix_yatramind_trips_owner_status_updated", "owner_id", "status", "updated_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(ForeignKey("yatramind_users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    departure_city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    destination: Mapped[str] = mapped_column(String(160), nullable=False)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    traveller_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    children_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    room_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    travel_type: Mapped[str] = mapped_column(String(24), nullable=False, default="Solo")
    total_group_budget: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    interests: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    preferences: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    budget_categories: Mapped[dict[str, str]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="draft")
    archived: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    owner: Mapped[User] = relationship(back_populates="trips")
    itinerary_items: Mapped[list["ItineraryItem"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan", passive_deletes=True,
        order_by="(ItineraryItem.day_number, ItineraryItem.sort_order)",
    )


class ItineraryItem(Base):
    __tablename__ = "yatramind_itinerary_items"
    __table_args__ = (Index("ix_yatramind_itinerary_trip_day_order", "trip_id", "day_number", "sort_order"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    trip_id: Mapped[str] = mapped_column(ForeignKey("yatramind_trips.id", ondelete="CASCADE"), nullable=False)
    day_number: Mapped[int] = mapped_column(Integer, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)
    time_label: Mapped[str] = mapped_column(String(40), nullable=False, default="Flexible")
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    location: Mapped[str | None] = mapped_column(String(240), nullable=True)
    category: Mapped[str] = mapped_column(String(48), nullable=False, default="Explore")
    estimated_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=Decimal("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    trip: Mapped[Trip] = relationship(back_populates="itinerary_items")


class Conversation(Base):
    __tablename__ = "yatramind_conversations"
    __table_args__ = (Index("ix_yatramind_conversations_owner_updated", "owner_id", "updated_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(ForeignKey("yatramind_users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False, default="New conversation")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    owner: Mapped[User] = relationship(back_populates="conversations")
    messages: Mapped[list["ConversationMessage"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", passive_deletes=True,
        order_by="(ConversationMessage.created_at, ConversationMessage.id)",
    )


class ConversationMessage(Base):
    __tablename__ = "yatramind_conversation_messages"
    __table_args__ = (
        UniqueConstraint("conversation_id", "turn_id", "role", name="uq_yatramind_message_turn_role"),
        Index("ix_yatramind_messages_conversation_created", "conversation_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    conversation_id: Mapped[str] = mapped_column(ForeignKey("yatramind_conversations.id", ondelete="CASCADE"), nullable=False)
    turn_id: Mapped[str] = mapped_column(String(36), nullable=False)
    role: Mapped[str] = mapped_column(String(12), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    conversation: Mapped[Conversation] = relationship(back_populates="messages")


class AssistantDailyUsage(Base):
    __tablename__ = "yatramind_assistant_daily_usage"

    owner_id: Mapped[str] = mapped_column(ForeignKey("yatramind_users.id", ondelete="CASCADE"), primary_key=True)
    usage_date: Mapped[date] = mapped_column(Date, primary_key=True)
    request_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class MarketBusiness(Base):
    __tablename__ = "yatramind_market_businesses"
    __table_args__ = (
        Index("ix_yatramind_market_destination_type", "destination", "business_type", "category"),
        Index("ix_yatramind_market_status", "data_status", "business_type"),
    )

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    business_type: Mapped[str] = mapped_column(String(24), nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    price_level: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    destination: Mapped[str] = mapped_column(String(120), nullable=False)
    address: Mapped[str | None] = mapped_column(String(320), nullable=True)
    area: Mapped[str] = mapped_column(String(140), nullable=False)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    opening_hours: Mapped[str | None] = mapped_column(Text, nullable=True)
    rating: Mapped[Decimal | None] = mapped_column(Numeric(2, 1), nullable=True)
    tags: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    image_url: Mapped[str | None] = mapped_column(String(700), nullable=True)
    data_status: Mapped[str] = mapped_column(String(24), nullable=False, default="DEMO")
    source: Mapped[str] = mapped_column(String(240), nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    menu_items: Mapped[list["MarketMenuItem"]] = relationship(back_populates="business", cascade="all, delete-orphan", passive_deletes=True)
    products: Mapped[list["MarketProduct"]] = relationship(back_populates="business", cascade="all, delete-orphan", passive_deletes=True)


class MarketMenuItem(Base):
    __tablename__ = "yatramind_market_menu_items"
    __table_args__ = (
        UniqueConstraint("business_id", "name", name="uq_yatramind_market_menu_name"),
        Index("ix_yatramind_market_menu_business_category", "business_id", "category"),
        Index("ix_yatramind_market_menu_comparison", "comparison_key"),
    )

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("yatramind_market_businesses.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False, default="Illustrative menu item; confirm actual ingredients and price in person.")
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    dietary_type: Mapped[str] = mapped_column(String(24), nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    availability: Mapped[str] = mapped_column(String(20), nullable=False)
    comparison_key: Mapped[str | None] = mapped_column(String(80), nullable=True)
    data_status: Mapped[str] = mapped_column(String(24), nullable=False, default="DEMO")
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    business: Mapped[MarketBusiness] = relationship(back_populates="menu_items")


class MarketProduct(Base):
    __tablename__ = "yatramind_market_products"
    __table_args__ = (
        UniqueConstraint("business_id", "name", name="uq_yatramind_market_product_name"),
        Index("ix_yatramind_market_product_business_category", "business_id", "category"),
        Index("ix_yatramind_market_product_comparison", "comparison_key"),
    )

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    business_id: Mapped[str] = mapped_column(ForeignKey("yatramind_market_businesses.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False, default="Illustrative product; verify specifications and price with the merchant.")
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    availability: Mapped[str] = mapped_column(String(20), nullable=False)
    comparison_key: Mapped[str | None] = mapped_column(String(80), nullable=True)
    data_status: Mapped[str] = mapped_column(String(24), nullable=False, default="DEMO")
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    business: Mapped[MarketBusiness] = relationship(back_populates="products")


class SavedPlace(Base):
    __tablename__ = "yatramind_saved_places"
    __table_args__ = (
        Index("ix_yatramind_saved_places_owner_saved", "user_id", "saved_at"),
        Index("ix_yatramind_saved_places_owner_trip", "user_id", "trip_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("yatramind_users.id", ondelete="CASCADE"), nullable=False)
    business_id: Mapped[str] = mapped_column(ForeignKey("yatramind_market_businesses.id", ondelete="CASCADE"), nullable=False)
    trip_id: Mapped[str | None] = mapped_column(ForeignKey("yatramind_trips.id", ondelete="CASCADE"), nullable=True)
    saved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    owner: Mapped[User] = relationship(back_populates="saved_places")
    business: Mapped[MarketBusiness] = relationship()
    trip: Mapped[Trip | None] = relationship()


class MarketSeedRecord(Base):
    __tablename__ = "yatramind_market_seed_records"

    seed_key: Mapped[str] = mapped_column(String(80), primary_key=True)
    applied_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
