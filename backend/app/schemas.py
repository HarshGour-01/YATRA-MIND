from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


BudgetCategory = Literal[
    "round_trip_transport", "accommodation", "food", "local_transport",
    "activities", "shopping", "taxes_fees", "emergency_reserve",
]


class TripInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=200)
    departure_city: str | None = Field(default=None, max_length=120)
    destination: str = Field(min_length=1, max_length=160)
    start_date: date | None = None
    end_date: date | None = None
    traveller_count: int = Field(ge=1, le=100)
    children_count: int = Field(default=0, ge=0, le=100)
    room_count: int = Field(default=1, ge=1, le=50)
    travel_type: Literal["Solo", "Friends", "Family", "Group", "Couple"] = "Solo"
    total_group_budget: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    currency: Literal["INR"] = "INR"
    interests: list[str] = Field(default_factory=list, max_length=20)
    preferences: dict[str, object] = Field(default_factory=dict)
    budget_categories: dict[BudgetCategory, Decimal] = Field(default_factory=dict)

    @field_validator("destination", "departure_city", "title")
    @classmethod
    def trim_text(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

    @field_validator("interests")
    @classmethod
    def clean_interests(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip()[:64] for value in values if value.strip()]
        return list(dict.fromkeys(cleaned))

    @field_validator("budget_categories")
    @classmethod
    def non_negative_budget_categories(cls, values: dict[str, Decimal]) -> dict[str, Decimal]:
        if any(not amount.is_finite() or amount < 0 for amount in values.values()):
            raise ValueError("Budget category amounts must be finite and non-negative")
        return values

    @model_validator(mode="after")
    def dates_are_ordered(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("Return date must be after the departure date")
        if not self.destination:
            raise ValueError("Destination is required")
        return self


class TripPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=200)
    departure_city: str | None = Field(default=None, max_length=120)
    destination: str | None = Field(default=None, min_length=1, max_length=160)
    start_date: date | None = None
    end_date: date | None = None
    traveller_count: int | None = Field(default=None, ge=1, le=100)
    children_count: int | None = Field(default=None, ge=0, le=100)
    room_count: int | None = Field(default=None, ge=1, le=50)
    travel_type: Literal["Solo", "Friends", "Family", "Group", "Couple"] | None = None
    total_group_budget: Decimal | None = Field(default=None, gt=0, max_digits=14, decimal_places=2)
    interests: list[str] | None = Field(default=None, max_length=20)
    preferences: dict[str, object] | None = None
    budget_categories: dict[BudgetCategory, Decimal] | None = None
    status: Literal["draft", "planned", "completed", "archived"] | None = None

    @model_validator(mode="after")
    def patch_values_are_valid(self):
        for field in ("destination", "title", "departure_city"):
            value = getattr(self, field)
            if value is not None:
                setattr(self, field, value.strip())
        categories = self.budget_categories or {}
        if any(not amount.is_finite() or amount < 0 for amount in categories.values()):
            raise ValueError("Budget category amounts must be finite and non-negative")
        return self


class ItineraryItemInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day_number: int = Field(ge=1, le=90)
    sort_order: int = Field(ge=0, le=500)
    time_label: str = Field(default="Flexible", min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)
    location: str | None = Field(default=None, max_length=240)
    category: str = Field(default="Explore", min_length=1, max_length=48)
    estimated_cost: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)

    @field_validator("time_label", "title", "description", "category", "location")
    @classmethod
    def trim_strings(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None


class ItineraryReplace(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[ItineraryItemInput] = Field(max_length=500)
