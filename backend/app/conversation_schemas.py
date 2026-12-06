from __future__ import annotations

from uuid import UUID

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ConversationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(default="New conversation", min_length=1, max_length=160)

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        return value.strip()


class AssistantReplyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    turn_id: UUID
    content: str = Field(min_length=1, max_length=3000)
    trip_id: UUID | None = None

    @field_validator("content")
    @classmethod
    def trim_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message content cannot be blank")
        return value


class ProposedItineraryItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    day_number: int = Field(ge=1, le=90)
    time_label: str = Field(default="Flexible", min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=800)
    location: str | None = Field(default=None, max_length=240)
    category: str = Field(default="Explore", min_length=1, max_length=48)
    estimated_cost: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)

    @field_validator("time_label", "title", "description", "category", "location")
    @classmethod
    def trim_strings(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None


class ItineraryProposal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[ProposedItineraryItem] = Field(min_length=1, max_length=8)
