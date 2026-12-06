from __future__ import annotations

import time

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

client = TestClient(app)


@pytest.fixture
def account_client(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("MANUS_PROJECT_ID", "yatramind-test-app")
    monkeypatch.setenv("MANUS_JWT_SECRET", "test-only-secret-that-is-never-deployed")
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
        yield test_client
    app.dependency_overrides.pop(get_db, None)
    engine.dispose()


def sign_in(test_client: TestClient, open_id: str) -> None:
    token = jwt.encode(
        {"appId": "yatramind-test-app", "openId": open_id, "name": open_id, "exp": int(time.time()) + 600},
        "test-only-secret-that-is-never-deployed",
        algorithm="HS256",
    )
    test_client.cookies.set("webdev_app_session", token)


def make_trip(test_client: TestClient, destination: str = "Jaipur") -> dict:
    response = test_client.post("/api/v1/trips", json={
        "title": f"{destination} with friends",
        "departure_city": "Mumbai",
        "destination": destination,
        "start_date": "2026-12-12",
        "end_date": "2026-12-16",
        "traveller_count": 2,
        "children_count": 0,
        "room_count": 1,
        "travel_type": "Friends",
        "total_group_budget": "24000",
        "currency": "INR",
        "interests": ["Food", "Culture"],
        "preferences": {"travel_style": "Balanced"},
        "budget_categories": {"food": "4000", "emergency_reserve": "1900"},
    })
    assert response.status_code == 201, response.text
    return response.json()["trip"]


def test_health_is_unauthenticated_and_ready() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "yatramind-api"}


def test_destinations_are_disclosed_as_demo() -> None:
    response = client.get("/api/v1/destinations", params={"q": "Jaipur"})
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) == 1
    assert rows[0]["name"] == "Jaipur"
    assert rows[0]["data_status"] == "DEMO"


def test_budget_calculates_expenses_reserve_and_per_person_values() -> None:
    response = client.post("/api/v1/budget/estimate", json={"total_group_budget": "10000", "traveller_count": 2})
    assert response.status_code == 200
    result = response.json()
    assert result["estimated_expenses"] == "9200"
    assert result["emergency_reserve"] == "800"
    assert result["remaining_group_budget"] == "800"
    assert result["per_person_budget"] == "5000.00"
    assert result["per_person_estimated_expenses"] == "4600.00"
    assert result["data_status"] == "DEMO"
    assert result["over_budget"] is False
    assert set(result["categories"]) == {
        "round_trip_transport", "accommodation", "food", "local_transport",
        "activities", "shopping", "taxes_fees", "emergency_reserve",
    }


def test_user_provided_estimates_are_not_silently_changed_when_over_budget() -> None:
    response = client.post("/api/v1/budget/estimate", json={
        "total_group_budget": "5000",
        "traveller_count": 1,
        "estimated_categories": {"round_trip_transport": "6000"},
    })
    assert response.status_code == 200
    result = response.json()
    assert result["estimated_expenses"] == "6000"
    assert result["remaining_group_budget"] == "-1000"
    assert result["over_budget"] is True
    assert result["data_status"] == "ESTIMATED"


def test_budget_rejects_zero_travellers_and_negative_category_values() -> None:
    zero_travellers = client.post("/api/v1/budget/estimate", json={"total_group_budget": "10000", "traveller_count": 0})
    negative_category = client.post("/api/v1/budget/estimate", json={"total_group_budget": "10000", "traveller_count": 2, "estimated_categories": {"food": "-1"}})
    assert zero_travellers.status_code == 422
    assert negative_category.status_code == 422


def test_trip_api_requires_a_verified_account(account_client: TestClient) -> None:
    assert account_client.get("/api/v1/trips").status_code == 401
    assert account_client.post("/api/v1/trips", json={"destination": "Jaipur"}).status_code == 401


def test_signed_in_account_creates_and_lists_only_its_owned_trip(account_client: TestClient) -> None:
    sign_in(account_client, "owner-A")
    profile = account_client.get("/api/v1/auth/me")
    assert profile.status_code == 200
    assert profile.json()["user"]["id"] == "owner-A"
    saved = make_trip(account_client)
    assert saved["destination"] == "Jaipur"
    assert saved["budget_categories"]["food"] == "4000"
    listed = account_client.get("/api/v1/trips")
    assert listed.status_code == 200
    assert listed.json()["count"] == 1
    assert listed.json()["items"][0]["id"] == saved["id"]


def test_another_user_cannot_get_update_or_delete_a_trip(account_client: TestClient) -> None:
    sign_in(account_client, "owner-A")
    trip = make_trip(account_client)
    sign_in(account_client, "owner-B")
    assert account_client.get(f"/api/v1/trips/{trip['id']}").status_code == 404
    assert account_client.patch(f"/api/v1/trips/{trip['id']}", json={"destination": "Goa"}).status_code == 404
    assert account_client.delete(f"/api/v1/trips/{trip['id']}").status_code == 404
    assert account_client.get("/api/v1/trips").json()["count"] == 0


def test_account_itinerary_items_replace_and_reload_in_order(account_client: TestClient) -> None:
    sign_in(account_client, "owner-A")
    trip = make_trip(account_client)
    response = account_client.put(f"/api/v1/trips/{trip['id']}/itinerary", json={"items": [
        {"day_number": 1, "sort_order": 1, "time_label": "12:00", "title": "Lunch", "description": "Local food", "category": "Food", "estimated_cost": "450"},
        {"day_number": 1, "sort_order": 0, "time_label": "09:00", "title": "Morning walk", "description": "", "category": "Explore", "estimated_cost": "0"},
        {"day_number": 2, "sort_order": 0, "time_label": "Flexible", "title": "Museum", "description": "", "category": "Culture", "estimated_cost": "900"},
    ]})
    assert response.status_code == 200, response.text
    restored = account_client.get(f"/api/v1/trips/{trip['id']}").json()["trip"]["itinerary"]
    assert [item["title"] for item in restored] == ["Morning walk", "Lunch", "Museum"]
    assert [item["day_number"] for item in restored] == [1, 1, 2]


def test_invalid_trip_fields_are_rejected(account_client: TestClient) -> None:
    sign_in(account_client, "owner-A")
    bad_dates = account_client.post("/api/v1/trips", json={
        "destination": "Jaipur", "start_date": "2026-12-16", "end_date": "2026-12-12",
        "traveller_count": 0, "total_group_budget": "-1",
    })
    assert bad_dates.status_code == 422



def fake_model_response(*_args, **_kwargs):
    import httpx
    request = httpx.Request("POST", "https://llm.test.invalid/v1/chat/completions")
    return httpx.Response(200, request=request, json={"choices": [{"message": {"content": "Here is a flexible planning idea. Check current details with an official source."}}]})


def test_conversation_reply_persists_and_is_private_and_idempotent(account_client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    import uuid
    import httpx
    from unittest.mock import Mock

    monkeypatch.setenv("MANUS_API_URL", "https://llm.test.invalid")
    monkeypatch.setenv("MANUS_API_KEY", "test-only-model-key")
    provider = Mock(side_effect=fake_model_response)
    monkeypatch.setattr(httpx, "post", provider)

    sign_in(account_client, "owner-A")
    created = account_client.post("/api/v1/conversations", json={"title": "Jaipur ideas"})
    assert created.status_code == 201, created.text
    conversation_id = created.json()["conversation"]["id"]
    turn_id = str(uuid.uuid4())
    reply = account_client.post(f"/api/v1/conversations/{conversation_id}/reply", json={"turn_id": turn_id, "content": "Plan a relaxed Jaipur weekend under INR 24000 for two."})
    assert reply.status_code == 200, reply.text
    result = reply.json()
    assert result["data_status"] == "AI_GUIDANCE_ONLY"
    assert result["daily_limit"] == 20
    assert result["user_message"]["role"] == "user"
    assert result["assistant_message"]["role"] == "assistant"
    assert result["assistant_message"]["content"].startswith("Here is a flexible")
    assert provider.call_args.kwargs["json"]["model"] == "gemini-3.8-flash"
    assert provider.call_args.kwargs["json"]["max_tokens"] == 1024
    assert "max_completion_tokens" not in provider.call_args.kwargs["json"]
    assert provider.call_args.kwargs["json"]["reasoning"] == {"effort": "low"}

    again = account_client.post(f"/api/v1/conversations/{conversation_id}/reply", json={"turn_id": turn_id, "content": "Plan a relaxed Jaipur weekend under INR 24000 for two."})
    assert again.status_code == 200
    assert again.json()["cached"] is True
    assert provider.call_count == 1
    loaded = account_client.get(f"/api/v1/conversations/{conversation_id}")
    assert [item["role"] for item in loaded.json()["conversation"]["messages"]] == ["user", "assistant"]

    sign_in(account_client, "owner-B")
    assert account_client.get(f"/api/v1/conversations/{conversation_id}").status_code == 404
    assert account_client.post(f"/api/v1/conversations/{conversation_id}/reply", json={"turn_id": str(uuid.uuid4()), "content": "Read another account's messages."}).status_code == 404


def test_assistant_enforces_daily_limit_without_unbounded_model_calls(account_client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    import uuid
    import httpx
    from unittest.mock import Mock

    monkeypatch.setenv("MANUS_API_URL", "https://llm.test.invalid")
    monkeypatch.setenv("MANUS_API_KEY", "test-only-model-key")
    provider = Mock(side_effect=fake_model_response)
    monkeypatch.setattr(httpx, "post", provider)

    sign_in(account_client, "owner-A")
    conversation = account_client.post("/api/v1/conversations", json={}).json()["conversation"]
    for _ in range(20):
        response = account_client.post(f"/api/v1/conversations/{conversation['id']}/reply", json={"turn_id": str(uuid.uuid4()), "content": "Suggest one general planning tip."})
        assert response.status_code == 200, response.text
    denied = account_client.post(f"/api/v1/conversations/{conversation['id']}/reply", json={"turn_id": str(uuid.uuid4()), "content": "Another request."})
    assert denied.status_code == 429
    assert "20-reply" in denied.json()["detail"]
    assert provider.call_count == 20


def test_conversation_api_requires_verified_user_and_validates_turns(account_client: TestClient) -> None:
    assert account_client.get("/api/v1/conversations").status_code == 401
    sign_in(account_client, "owner-A")
    conversation = account_client.post("/api/v1/conversations", json={}).json()["conversation"]
    invalid = account_client.post(f"/api/v1/conversations/{conversation['id']}/reply", json={"turn_id": "not-a-uuid", "content": "Hello"})
    assert invalid.status_code == 422
