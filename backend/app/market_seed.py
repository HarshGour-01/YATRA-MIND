from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, cast

from sqlalchemy.orm import Session

from .database import get_session_factory
from .market_data import ALL_BUSINESSES, DEMO_SOURCE, DEMO_STATUS, FIXTURE_UPDATED_AT
from .models import MarketBusiness, MarketMenuItem, MarketProduct, MarketSeedRecord

SEED_KEY = "jaipur-market-demo-v1"


def seed_jaipur_market(session: Session) -> dict[str, int | str]:
    created_businesses = 0
    created_menu_items = 0
    created_products = 0
    for fixture in ALL_BUSINESSES:
        raw = {key: value for key, value in fixture.items() if key not in {"menu_items", "products"}}
        business_values = {
            **raw,
            "data_status": DEMO_STATUS,
            "source": DEMO_SOURCE,
            "last_updated": FIXTURE_UPDATED_AT,
            "rating": None,
            "opening_hours": None,
            "website": None,
        }
        business = session.get(MarketBusiness, str(fixture["id"]))
        if business is None:
            business = MarketBusiness(**business_values)
            session.add(business)
            session.flush()
            created_businesses += 1
        menu_items = cast(tuple[dict[str, Any], ...], fixture.get("menu_items", ()))
        for raw_item in menu_items:
            item_values = {
                **raw_item,
                "business_id": str(fixture["id"]),
                "currency": "INR",
                "data_status": DEMO_STATUS,
                "last_updated": FIXTURE_UPDATED_AT,
            }
            if session.get(MarketMenuItem, str(raw_item["id"])) is None:
                session.add(MarketMenuItem(**item_values))
                created_menu_items += 1
        products = cast(tuple[dict[str, Any], ...], fixture.get("products", ()))
        for raw_product in products:
            product_values = {
                **raw_product,
                "business_id": str(fixture["id"]),
                "currency": "INR",
                "data_status": DEMO_STATUS,
                "last_updated": FIXTURE_UPDATED_AT,
            }
            if session.get(MarketProduct, str(raw_product["id"])) is None:
                session.add(MarketProduct(**product_values))
                created_products += 1

    if session.get(MarketSeedRecord, SEED_KEY) is None:
        session.add(MarketSeedRecord(seed_key=SEED_KEY, applied_at=datetime.now(timezone.utc)))
    session.commit()
    return {
        "seed_key": SEED_KEY,
        "businesses_created": created_businesses,
        "menu_items_created": created_menu_items,
        "products_created": created_products,
    }


def main() -> int:
    factory = get_session_factory()
    with factory() as session:
        result = seed_jaipur_market(session)
    print("YatraMind Jaipur market demo seed complete:", result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
