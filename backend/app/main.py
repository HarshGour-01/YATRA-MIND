from __future__ import annotations

import os
from decimal import Decimal
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .market import router as market_router
from .database import get_engine
from .assistant import router as assistant_router
from .readiness import verify_readiness
from .trips import router as trip_router

app = FastAPI(
    title="YatraMind API",
    version="0.3.0",
    description="Versioned travel-planning API. Provider and sample outputs disclose their data provenance.",
)
app.include_router(trip_router)
app.include_router(assistant_router)
app.include_router(market_router)

CATEGORY_SHARES: dict[str, Decimal] = {
    "round_trip_transport": Decimal("0.22"),
    "accommodation": Decimal("0.27"),
    "food": Decimal("0.16"),
    "local_transport": Decimal("0.08"),
    "activities": Decimal("0.10"),
    "shopping": Decimal("0.05"),
    "taxes_fees": Decimal("0.04"),
    "emergency_reserve": Decimal("0.08"),
}
EXPENSE_CATEGORIES = tuple(name for name in CATEGORY_SHARES if name != "emergency_reserve")


class BudgetEstimateRequest(BaseModel):
    total_group_budget: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    traveller_count: int = Field(ge=1, le=100)
    estimated_categories: dict[str, Decimal] = Field(default_factory=dict)
    currency: Literal["INR"] = "INR"

    @field_validator("estimated_categories")
    @classmethod
    def validate_categories(cls, value: dict[str, Decimal]) -> dict[str, Decimal]:
        unknown = set(value) - set(CATEGORY_SHARES)
        if unknown:
            raise ValueError(f"Unsupported budget categories: {', '.join(sorted(unknown))}")
        for key, amount in value.items():
            if not amount.is_finite() or amount < 0:
                raise ValueError(f"Budget category '{key}' must be a finite, non-negative amount")
        return value


class Destination(BaseModel):
    name: str
    region: str
    description: str
    data_status: Literal["DEMO"] = "DEMO"


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "yatramind-api"}


@app.get("/health/ready", tags=["system"])
def readiness() -> dict[str, str]:
    verify_readiness()
    return {"status": "ready", "service": "yatramind-api"}


@app.get("/api/v1/status", tags=["system"])
def api_status() -> dict[str, object]:
    configured = bool(os.getenv("DATABASE_URL"))
    return {
        "service": "YatraMind API",
        "api_version": "v1",
        "database_configured": configured,
        "database_status": "configured; readiness is checked separately" if configured else "unavailable",
        "authenticated_trip_storage": "requires verified Manus session and applied migrations",
    }


@app.get("/api/v1/integrations/status", tags=["integrations"])
def integration_status() -> dict[str, object]:
    requirements = {
        "gemini": ("GEMINI_API_KEY",),
        "weather": ("OPENWEATHER_API_KEY",),
        "places": ("GEOAPIFY_API_KEY",),
        "hotels": ("AMADEUS_CLIENT_ID", "AMADEUS_CLIENT_SECRET", "AMADEUS_BASE_URL"),
        "translation": ("GOOGLE_TRANSLATE_API_KEY", "GOOGLE_CLOUD_PROJECT_ID"),
        "payments_test_mode": ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"),
    }
    providers = {
        name: {
            "status": "UNAVAILABLE" if not all(os.getenv(key) for key in keys) else "NOT_VERIFIED",
            "configured": all(bool(os.getenv(key)) for key in keys),
        }
        for name, keys in requirements.items()
    }
    managed_ai_configured = bool(
        (os.getenv("BUILT_IN_FORGE_API_URL") or os.getenv("MANUS_API_URL"))
        and (os.getenv("BUILT_IN_FORGE_API_KEY") or os.getenv("MANUS_API_KEY"))
    )
    providers["ai_assistant"] = {
        "status": "CONFIGURED" if managed_ai_configured else "UNAVAILABLE",
        "configured": managed_ai_configured,
        "model": "gemini-3.8-flash",
        "data_status": "AI_GUIDANCE_ONLY",
        "live_search": False,
        "daily_limit_per_account": 20,
        "project_credits_used_per_reply": True,
    }
    return {"providers": providers, "data_status": "UNAVAILABLE"}


@app.get("/api/v1/destinations", response_model=list[Destination], tags=["destinations"])
def demo_destinations(q: str | None = None) -> list[Destination]:
    fixtures = [
        Destination(name="Jaipur", region="Rajasthan, India", description="Sample heritage, craft, and local-food discovery."),
        Destination(name="Manali", region="Himachal Pradesh, India", description="Sample mountain, pine-trail, and valley discovery."),
        Destination(name="Goa", region="Western India", description="Sample coastal, neighbourhood, and local-food discovery."),
        Destination(name="Kerala", region="Southern India", description="Sample backwater and green-landscape discovery."),
        Destination(name="Udaipur", region="Rajasthan, India", description="Sample lakeside and heritage discovery."),
    ]
    if not q:
        return fixtures
    query = q.strip().casefold()
    return [item for item in fixtures if query in f"{item.name} {item.region} {item.description}".casefold()]


@app.post("/api/v1/budget/estimate", tags=["budget"])
def budget_estimate(payload: BudgetEstimateRequest) -> dict[str, object]:
    if payload.estimated_categories:
        categories = {name: payload.estimated_categories.get(name, Decimal("0")) for name in CATEGORY_SHARES}
        data_status = "ESTIMATED"
        source = "user-provided planning estimates"
    else:
        categories = {name: (payload.total_group_budget * share).quantize(Decimal("1")) for name, share in CATEGORY_SHARES.items()}
        data_status = "DEMO"
        source = "illustrative sample allocation; no supplier prices retrieved"
    estimated_expenses = sum((categories[name] for name in EXPENSE_CATEGORIES), Decimal("0"))
    emergency_reserve = categories["emergency_reserve"]
    remaining_group = payload.total_group_budget - estimated_expenses
    travellers = Decimal(payload.traveller_count)
    return {
        "currency": payload.currency,
        "total_group_budget": str(payload.total_group_budget),
        "estimated_expenses": str(estimated_expenses),
        "emergency_reserve": str(emergency_reserve),
        "remaining_group_budget": str(remaining_group),
        "traveller_count": payload.traveller_count,
        "per_person_budget": str((payload.total_group_budget / travellers).quantize(Decimal("0.01"))),
        "per_person_estimated_expenses": str((estimated_expenses / travellers).quantize(Decimal("0.01"))),
        "per_person_remaining": str((remaining_group / travellers).quantize(Decimal("0.01"))),
        "categories": {name: str(value) for name, value in categories.items()},
        "over_budget": estimated_expenses > payload.total_group_budget,
        "data_status": data_status,
        "source": source,
    }
