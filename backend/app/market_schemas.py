from __future__ import annotations

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SaveMarketPlaceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    business_id: str = Field(min_length=1, max_length=80)
    trip_id: UUID | None = None
    mode: Literal["food", "shopping"]

    @field_validator("business_id")
    @classmethod
    def trim_business_id(cls, value: str) -> str:
        return value.strip()
