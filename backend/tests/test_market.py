from __future__ import annotations

import time
from decimal import Decimal

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.market_data import DEMO_STATUS
from app.market_seed import seed_jaipur_market
from app.models import MarketBusiness, MarketMenuItem, MarketProduct, MarketSeedRecord

TEST_SECRET = "market-test-secret-key-that-is-at-least-32-bytes-long"


@pytest.fixture
def market_environment(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("MANUS_PROJECT_ID", "yatramind-market-test")
    monkeypatch.setenv("MANUS_JWT_SECRET", TEST_SECRET)
    engine = create_engine("sqlite+pysqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_db():
        with factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client, factory
    app.dependency_overrides.pop(get_db, None)
    engine.dispose()


def sign_in(client: TestClient, open_id: str) -> None:
    token = jwt.encode(
        {"appId": "yatramind-market-test", "openId": open_id, "name": open_id, "exp": int(time.time()) + 600},
        TEST_SECRET,
        algorithm="HS256",
    )
    client.cookies.set("webdev_app_session", token)


def seed(factory) -> dict[str, int | str]:
    with factory() as session:
        return seed_jaipur_market(session)


def test_seed_is_repeatable_and_preserves_existing_records(market_environment) -> None:
    client, factory = market_environment
    first = seed(factory)
    assert first["businesses_created"] == 8
    assert first["menu_items_created"] == 25
    assert first["products_created"] == 22

    with factory() as session:
        listing = session.get(MarketBusiness, "shop-budget-bazaar-finds")
        assert listing is not None
        listing.description = "A user-reviewed demo description."
        session.commit()

    second = seed(factory)
    assert second["businesses_created"] == 0
    assert second["menu_items_created"] == 0
    assert second["products_created"] == 0
    with factory() as session:
        assert session.scalar(select(func.count()).select_from(MarketBusiness)) == 8
        assert session.scalar(select(func.count()).select_from(MarketMenuItem)) == 25
        assert session.scalar(select(func.count()).select_from(MarketProduct)) == 22
        assert session.scalar(select(func.count()).select_from(MarketSeedRecord)) == 1
        listing = session.get(MarketBusiness, "shop-budget-bazaar-finds")
        assert listing is not None and listing.description == "A user-reviewed demo description."
        assert all(row.data_status == DEMO_STATUS and row.rating is None and row.opening_hours is None for row in session.scalars(select(MarketBusiness)).all())


def test_food_and_shopping_search_filters_and_honest_unavailability(market_environment) -> None:
    client, factory = market_environment
    seed(factory)

    vegan = client.get("/api/v1/food/outlets", params={"dietary": "vegan"})
    assert vegan.status_code == 200
    assert [row["id"] for row in vegan.json()["items"]] == ["food-pink-city-street-kitchen", "food-royal-thali-house"]
    assert vegan.json()["data_status"] == "DEMO"

    unavailable_menu_item = client.get("/api/v1/food/outlets", params={"q": "Dhokla", "availability": "unavailable"})
    assert unavailable_menu_item.status_code == 200
    assert len(unavailable_menu_item.json()["items"]) == 1
    assert unavailable_menu_item.json()["items"][0]["id"] == "food-pink-city-street-kitchen"

    product = client.get("/api/v1/shopping/shops/shop-budget-bazaar-finds/products", params={"q": "scarf", "availability": "available"})
    assert product.status_code == 200
    assert [item["name"] for item in product.json()["items"]] == ["Cotton Scarf"]

    missing_city = client.get("/api/v1/market/search", params={"destination": "Goa", "mode": "all"})
    assert missing_city.status_code == 200
    assert missing_city.json()["count"] == 0
    assert missing_city.json()["data_status"] == "UNAVAILABLE"

    rating_sort = client.get("/api/v1/food/outlets", params={"sort_by": "highest_rating"})
    assert rating_sort.status_code == 422
    mismatched_range = client.get("/api/v1/shopping/shops", params={"min_price": "500", "max_price": "100"})
    assert mismatched_range.status_code == 422

    clothing_shops = client.get("/api/v1/shopping/shops", params={"category": "clothing"})
    assert {row["id"] for row in clothing_shops.json()["items"]} == {"shop-budget-bazaar-finds", "shop-pink-city-textile-house", "shop-jaipur-premium-collections"}

    traditional_shops = client.get("/api/v1/shopping/shops", params={"category": "traditional-products"})
    assert {row["id"] for row in traditional_shops.json()["items"]} == {"shop-pink-city-textile-house", "shop-royal-handicraft-studio"}

    local_market_shops = client.get("/api/v1/shopping/shops", params={"category": "local-market"})
    assert {row["id"] for row in local_market_shops.json()["items"]} == {"shop-budget-bazaar-finds"}
    budget_friendly_shops = client.get("/api/v1/shopping/shops", params={"category": "budget-friendly"})
    assert {row["id"] for row in budget_friendly_shops.json()["items"]} == {"shop-budget-bazaar-finds", "shop-pink-city-textile-house"}

    budget_shops = client.get("/api/v1/shopping/shops", params={"price_level": "budget"})
    assert {row["id"] for row in budget_shops.json()["items"]} == {"shop-budget-bazaar-finds", "shop-pink-city-textile-house"}
    mid_range_shops = client.get("/api/v1/shopping/shops", params={"price_level": "mid-range"})
    assert {row["id"] for row in mid_range_shops.json()["items"]} == {"shop-pink-city-textile-house", "shop-royal-handicraft-studio"}
    premium_shops = client.get("/api/v1/shopping/shops", params={"price_level": "premium"})
    assert {row["id"] for row in premium_shops.json()["items"]} == {"shop-jaipur-premium-collections"}

    combined_vegan = client.get("/api/v1/market/search", params={"mode": "all", "dietary": "vegan"})
    assert {row["id"] for row in combined_vegan.json()["items"] if row["business_type"] == "shopping"} == {
        "shop-pink-city-textile-house", "shop-royal-handicraft-studio", "shop-budget-bazaar-finds", "shop-jaipur-premium-collections"
    }


def test_comparisons_include_only_matching_items_and_calculate_extrema(market_environment) -> None:
    client, factory = market_environment
    seed(factory)

    cotton = client.get("/api/v1/shopping/compare", params={"comparison_key": "cotton-scarf"})
    assert cotton.status_code == 200
    assert sorted(row["price"] for row in cotton.json()["items"]) == ["150.00", "250.00", "400.00"]
    assert cotton.json()["lowest_price"] == "150.00"
    assert cotton.json()["highest_price"] == "400.00"
    assert cotton.json()["difference"] == "250.00"

    with factory() as session:
        scarf = session.get(MarketProduct, "product-budget-scarf")
        assert scarf is not None
        scarf.price = Decimal("125.00")
        session.commit()
    recalculated = client.get("/api/v1/shopping/compare", params={"comparison_key": "cotton-scarf"})
    assert recalculated.json()["lowest_price"] == "125.00"
    assert recalculated.json()["difference"] == "275.00"

    kachori = client.get("/api/v1/food/compare", params={"comparison_key": "kachori"})
    assert kachori.status_code == 200
    assert {row["business"]["name"] for row in kachori.json()["items"]} == {"Pink City Street Kitchen", "Hawa Mahal Food Point"}
    assert kachori.json()["difference"] == "0.00"

    jutti = client.get("/api/v1/shopping/compare", params={"comparison_key": "traditional-jutti"})
    assert jutti.status_code == 200
    assert {row["availability"] for row in jutti.json()["items"]} == {"available", "unavailable"}
    assert jutti.json()["difference"] == "300.00"


def test_demo_pins_are_approximate_and_require_latitude_longitude_pair(market_environment) -> None:
    client, factory = market_environment
    seed(factory)
    nearby = client.get("/api/v1/market/nearby")
    assert nearby.status_code == 200
    assert nearby.json()["count"] == 8
    assert "demonstration" in nearby.json()["distance_disclosure"].casefold()
    assert all("not a verified merchant address" in row["location_label"].casefold() for row in nearby.json()["items"])
    incomplete = client.get("/api/v1/market/nearby", params={"latitude": 26.9})
    assert incomplete.status_code == 422


def test_approximate_radius_filters_and_globally_sorts_combined_market_results(market_environment) -> None:
    client, factory = market_environment
    seed(factory)
    nearby = client.get("/api/v1/market/search", params={"mode": "all", "sort_by": "nearest"})
    assert nearby.status_code == 200
    distances = [item["distance_km"] for item in nearby.json()["items"]]
    assert distances == sorted(distances)

    within_one_km = client.get("/api/v1/market/search", params={"mode": "all", "max_distance_km": "1"})
    assert within_one_km.status_code == 200
    assert 0 < within_one_km.json()["count"] < 8
    assert all(item["distance_km"] <= 1 for item in within_one_km.json()["items"])
    assert client.get("/api/v1/market/search", params={"mode": "all", "max_distance_km": "0"}).status_code == 422


def test_saved_places_are_authenticated_idempotent_and_owner_trip_scoped(market_environment) -> None:
    client, factory = market_environment
    seed(factory)
    assert client.get("/api/v1/market/saved").status_code == 401

    sign_in(client, "market-owner-A")
    assert client.get("/api/v1/auth/me").status_code == 200
    trip_response = client.post("/api/v1/trips", json={
        "title": "Jaipur weekend", "departure_city": "Mumbai", "destination": "Jaipur",
        "start_date": "2026-12-12", "end_date": "2026-12-16", "traveller_count": 2,
        "children_count": 0, "room_count": 1, "travel_type": "Friends",
        "total_group_budget": "24000", "currency": "INR", "interests": ["Food"],
        "preferences": {}, "budget_categories": {},
    })
    assert trip_response.status_code == 201, trip_response.text
    trip_id = trip_response.json()["trip"]["id"]
    payload = {"business_id": "food-pink-city-street-kitchen", "mode": "food", "trip_id": trip_id}
    saved = client.post("/api/v1/market/save", json=payload)
    assert saved.status_code == 200, saved.text
    assert saved.json()["created"] is True
    assert saved.json()["saved"]["trip_id"] == trip_id
    duplicate = client.post("/api/v1/market/save", json=payload)
    assert duplicate.status_code == 200
    assert duplicate.json()["created"] is False
    assert client.get("/api/v1/market/saved").json()["count"] == 1

    saved_id = saved.json()["saved"]["id"]
    sign_in(client, "market-owner-B")
    assert client.get("/api/v1/market/saved").json()["count"] == 0
    assert client.delete(f"/api/v1/market/saved/{saved_id}").status_code == 404
    foreign_trip = client.post("/api/v1/market/save", json=payload)
    assert foreign_trip.status_code == 404
    assert client.post("/api/v1/market/save", json={"business_id": "food-pink-city-street-kitchen", "mode": "shopping"}).status_code == 404

    sign_in(client, "market-owner-A")
    assert client.delete(f"/api/v1/market/saved/{saved_id}").status_code == 204
    assert client.get("/api/v1/market/saved").json()["count"] == 0
