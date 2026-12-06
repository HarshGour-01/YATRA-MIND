from __future__ import annotations

import math
import re
from collections.abc import Sequence
from decimal import Decimal
from typing import Literal
from uuid import NAMESPACE_URL, UUID, uuid5

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from .auth import AccountPrincipal, require_account
from .database import get_db
from .market_data import DEMO_STATUS, DEMO_WARNING, JAIPUR_DEMO_ANCHOR
from .market_schemas import SaveMarketPlaceInput
from .models import MarketBusiness, MarketMenuItem, MarketProduct, SavedPlace, Trip
from .trips import _profile

router = APIRouter(prefix="/api/v1", tags=["local market"])
Availability = Literal["all", "available", "unavailable"]
Dietary = Literal["all", "vegetarian", "vegan", "non-vegetarian"]
SortBy = Literal["recommended", "lowest_price", "highest_price", "nearest", "highest_rating", "most_available"]


def _item_rows(business: MarketBusiness) -> Sequence[MarketMenuItem | MarketProduct]:
    return business.menu_items if business.business_type == "food" else business.products


def _key(value: str) -> str:
    return re.sub(r"[^a-z0-9-]", "", value.strip().casefold().replace(" ", "-"))


def _distance_km(latitude: Decimal | float | None, longitude: Decimal | float | None, origin: tuple[float, float] = JAIPUR_DEMO_ANCHOR) -> float | None:
    if latitude is None or longitude is None:
        return None
    lat1, lon1, lat2, lon2 = map(math.radians, (float(latitude), float(longitude), origin[0], origin[1]))
    delta_lat, delta_lon = lat2 - lat1, lon2 - lon1
    value = math.sin(delta_lat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lon / 2) ** 2
    return round(6371.0 * 2 * math.asin(math.sqrt(value)), 1)


def _item_json(item: MarketMenuItem | MarketProduct) -> dict[str, object]:
    value: dict[str, object] = {
        "id": item.id,
        "name": item.name,
        "description": item.description,
        "category": item.category,
        "price": str(item.price),
        "currency": item.currency,
        "availability": item.availability,
        "comparison_key": item.comparison_key,
        "data_status": item.data_status,
        "last_updated": item.last_updated.isoformat(),
    }
    if isinstance(item, MarketMenuItem):
        value["dietary_type"] = item.dietary_type
    return value


def _business_json(
    business: MarketBusiness,
    *,
    include_items: bool = False,
    visible_items: Sequence[MarketMenuItem | MarketProduct] | None = None,
    origin: tuple[float, float] = JAIPUR_DEMO_ANCHOR,
) -> dict[str, object]:
    all_items = _item_rows(business)
    price_items = [item for item in (visible_items if visible_items is not None else all_items) if item.availability == "available"]
    if not price_items:
        price_items = visible_items if visible_items is not None else all_items
    starting = min((item.price for item in price_items), default=None)
    available = sum(item.availability == "available" for item in all_items)
    value: dict[str, object] = {
        "id": business.id,
        "name": business.name,
        "business_type": business.business_type,
        "category": business.category,
        "price_level": business.price_level,
        "description": business.description,
        "destination": business.destination,
        "address": business.address,
        "area": business.area,
        "latitude": float(business.latitude) if business.latitude is not None else None,
        "longitude": float(business.longitude) if business.longitude is not None else None,
        "website": business.website,
        "opening_hours": business.opening_hours,
        "rating": str(business.rating) if business.rating is not None else None,
        "tags": business.tags or [],
        "image_url": business.image_url,
        "data_status": business.data_status,
        "source": business.source,
        "last_updated": business.last_updated.isoformat(),
        "starting_price": str(starting) if starting is not None else None,
        "currency": "INR",
        "item_count": len(all_items),
        "available_count": available,
        "unavailable_count": len(all_items) - available,
        "distance_km": _distance_km(business.latitude, business.longitude, origin),
        "distance_label": "Approximate demo-pin distance from the Jaipur demo anchor; not the visitor's live location.",
        "location_label": "Approximate demonstration area only; not a verified merchant address.",
        "data_warning": DEMO_WARNING,
    }
    if include_items:
        value["items"] = [_item_json(item) for item in sorted(all_items, key=lambda item: item.price)]
    else:
        value["items_preview"] = [_item_json(item) for item in all_items[:3]]
    return value


def _query_businesses(session: Session, business_type: str | None) -> list[MarketBusiness]:
    statement = select(MarketBusiness).options(
        selectinload(MarketBusiness.menu_items),
        selectinload(MarketBusiness.products),
    ).order_by(MarketBusiness.name)
    if business_type:
        statement = statement.where(MarketBusiness.business_type == business_type)
    return list(session.scalars(statement).unique().all())


def _filtered_businesses(
    session: Session,
    *,
    business_type: str | None,
    destination: str,
    q: str,
    category: str | None,
    price_level: str | None,
    min_price: Decimal | None,
    max_price: Decimal | None,
    max_distance_km: float | None,
    availability: Availability,
    dietary: Dietary,
    sort_by: SortBy,
    origin: tuple[float, float] = JAIPUR_DEMO_ANCHOR,
) -> list[dict[str, object]]:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=422, detail="Minimum price must be less than or equal to maximum price.")
    if sort_by == "highest_rating":
        raise HTTPException(status_code=422, detail="Verified rating data is unavailable; rating sorting is disabled.")
    if destination.strip().casefold() != "jaipur":
        return []
    query = q.strip().casefold()
    normalized_category = _key(category) if category and category != "all" else ""
    output: list[dict[str, object]] = []
    for business in _query_businesses(session, business_type):
        business_categories = {_key(business.category)}
        business_categories.update(_key(tag) for tag in business.tags or [])
        if max_distance_km is not None:
            distance = _distance_km(business.latitude, business.longitude, origin)
            if distance is None or distance > max_distance_km:
                continue
        if price_level and price_level != "all" and _key(price_level) not in _key(business.price_level):
            continue
        rows = _item_rows(business)
        matching: list[MarketMenuItem | MarketProduct] = []
        for item in rows:
            if query and query not in f"{item.name} {item.description} {item.category}".casefold():
                continue
            if normalized_category and normalized_category not in business_categories and normalized_category != _key(item.category):
                continue
            if min_price is not None and item.price < min_price:
                continue
            if max_price is not None and item.price > max_price:
                continue
            if availability != "all" and item.availability != availability:
                continue
            if dietary != "all" and isinstance(item, MarketMenuItem) and item.dietary_type != dietary:
                continue
            matching.append(item)
        business_text = f"{business.name} {business.description} {business.destination} {business.area} {' '.join(business.tags or [])}".casefold()
        if query and query not in business_text and not matching:
            continue
        category_requires_item_match = bool(normalized_category and normalized_category not in business_categories)
        item_filter_active = min_price is not None or max_price is not None or availability != "all" or dietary != "all"
        if (category_requires_item_match or item_filter_active) and not matching:
            continue
        output.append(_business_json(business, visible_items=matching or rows, origin=origin))
    if sort_by == "lowest_price":
        output.sort(key=lambda item: Decimal(str(item["starting_price"])) if item["starting_price"] else Decimal("Infinity"))
    elif sort_by == "highest_price":
        output.sort(key=lambda item: Decimal(str(item["starting_price"])) if item["starting_price"] else Decimal("-Infinity"), reverse=True)
    elif sort_by == "nearest":
        output.sort(key=lambda item: item["distance_km"] if isinstance(item["distance_km"], (float, int)) else float("inf"))
    elif sort_by == "most_available":
        output.sort(key=lambda item: item["available_count"] if isinstance(item["available_count"], int) else 0, reverse=True)
    return output


def _list_response(items: list[dict[str, object]], destination: str) -> dict[str, object]:
    return {
        "items": items,
        "count": len(items),
        "destination": destination.strip(),
        "data_status": DEMO_STATUS if items else "UNAVAILABLE",
        "source": "Fictional YatraMind demo fixtures; no live merchant feed queried.",
        "notice": DEMO_WARNING if items else "No demo market catalogue is available for this destination.",
    }


def _read_items(
    session: Session,
    *,
    business_type: str,
    destination: str,
    q: str = "",
    category: str | None = None,
    price_level: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    max_distance_km: float | None = None,
    availability: Availability = "all",
    dietary: Dietary = "all",
    sort_by: SortBy = "recommended",
) -> list[dict[str, object]]:
    return _filtered_businesses(
        session,
        business_type=business_type,
        destination=destination,
        q=q,
        category=category,
        price_level=price_level,
        min_price=min_price,
        max_price=max_price,
        max_distance_km=max_distance_km,
        availability=availability,
        dietary=dietary,
        sort_by=sort_by,
    )


@router.get("/food/outlets")
def food_outlets(
    q: str = Query(default="", max_length=120),
    destination: str = Query(default="Jaipur", max_length=100),
    category: str | None = Query(default=None, max_length=48),
    price_level: str | None = Query(default=None, max_length=32),
    min_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_distance_km: float | None = Query(default=None, gt=0, le=100),
    availability: Availability = "all",
    dietary: Dietary = "all",
    sort_by: SortBy = "recommended",
    session: Session = Depends(get_db),
) -> dict[str, object]:
    return _list_response(_read_items(session, business_type="food", destination=destination, q=q, category=category, price_level=price_level, min_price=min_price, max_price=max_price, max_distance_km=max_distance_km, availability=availability, dietary=dietary, sort_by=sort_by), destination)


@router.get("/food/outlets/{outlet_id}")
def food_outlet(outlet_id: str, session: Session = Depends(get_db)) -> dict[str, object]:
    business = session.scalar(select(MarketBusiness).options(selectinload(MarketBusiness.menu_items), selectinload(MarketBusiness.products)).where(MarketBusiness.id == outlet_id, MarketBusiness.business_type == "food"))
    if business is None:
        raise HTTPException(status_code=404, detail="Food listing not found.")
    return {"outlet": _business_json(business, include_items=True)}


@router.get("/food/outlets/{outlet_id}/menu")
def food_menu(
    outlet_id: str,
    category: str | None = Query(default=None, max_length=32),
    availability: Availability = "all",
    q: str = Query(default="", max_length=120),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    business = session.scalar(select(MarketBusiness).where(MarketBusiness.id == outlet_id, MarketBusiness.business_type == "food"))
    if business is None:
        raise HTTPException(status_code=404, detail="Food listing not found.")
    statement = select(MarketMenuItem).where(MarketMenuItem.business_id == outlet_id)
    if category:
        statement = statement.where(MarketMenuItem.category.ilike(category))
    if availability != "all":
        statement = statement.where(MarketMenuItem.availability == availability)
    if q.strip():
        statement = statement.where(MarketMenuItem.name.ilike(f"%{q.strip()}%"))
    items = session.scalars(statement.order_by(MarketMenuItem.price, MarketMenuItem.name)).all()
    return {"business_id": business.id, "business_name": business.name, "items": [_item_json(item) for item in items], "count": len(items), "data_status": DEMO_STATUS, "notice": DEMO_WARNING}


@router.get("/shopping/shops")
def shopping_shops(
    q: str = Query(default="", max_length=120),
    destination: str = Query(default="Jaipur", max_length=100),
    category: str | None = Query(default=None, max_length=48),
    price_level: str | None = Query(default=None, max_length=32),
    min_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_distance_km: float | None = Query(default=None, gt=0, le=100),
    availability: Availability = "all",
    sort_by: SortBy = "recommended",
    session: Session = Depends(get_db),
) -> dict[str, object]:
    return _list_response(_read_items(session, business_type="shopping", destination=destination, q=q, category=category, price_level=price_level, min_price=min_price, max_price=max_price, max_distance_km=max_distance_km, availability=availability, sort_by=sort_by), destination)


@router.get("/shopping/shops/{shop_id}")
def shopping_shop(shop_id: str, session: Session = Depends(get_db)) -> dict[str, object]:
    business = session.scalar(select(MarketBusiness).options(selectinload(MarketBusiness.menu_items), selectinload(MarketBusiness.products)).where(MarketBusiness.id == shop_id, MarketBusiness.business_type == "shopping"))
    if business is None:
        raise HTTPException(status_code=404, detail="Shop listing not found.")
    return {"shop": _business_json(business, include_items=True)}


@router.get("/shopping/shops/{shop_id}/products")
def shopping_products(
    shop_id: str,
    category: str | None = Query(default=None, max_length=48),
    availability: Availability = "all",
    q: str = Query(default="", max_length=120),
    sort_by: Literal["recommended", "lowest_price", "highest_price"] = "recommended",
    session: Session = Depends(get_db),
) -> dict[str, object]:
    business = session.scalar(select(MarketBusiness).where(MarketBusiness.id == shop_id, MarketBusiness.business_type == "shopping"))
    if business is None:
        raise HTTPException(status_code=404, detail="Shop listing not found.")
    statement = select(MarketProduct).where(MarketProduct.business_id == shop_id)
    if category:
        statement = statement.where(MarketProduct.category.ilike(category))
    if availability != "all":
        statement = statement.where(MarketProduct.availability == availability)
    if q.strip():
        statement = statement.where(MarketProduct.name.ilike(f"%{q.strip()}%"))
    ordering = MarketProduct.price.desc() if sort_by == "highest_price" else MarketProduct.price.asc()
    items = session.scalars(statement.order_by(ordering, MarketProduct.name)).all()
    return {"business_id": business.id, "business_name": business.name, "items": [_item_json(item) for item in items], "count": len(items), "data_status": DEMO_STATUS, "notice": DEMO_WARNING}


def _compare(session: Session, item_type: Literal["food", "shopping"], comparison_key: str) -> dict[str, object]:
    normalized = _key(comparison_key)
    if not normalized:
        raise HTTPException(status_code=422, detail="Choose a comparable item to compare.")
    if item_type == "food":
        query = select(MarketMenuItem).options(joinedload(MarketMenuItem.business)).where(MarketMenuItem.comparison_key == normalized)
    else:
        query = select(MarketProduct).options(joinedload(MarketProduct.business)).where(MarketProduct.comparison_key == normalized)
    rows = list(session.scalars(query).unique().all())
    if not rows:
        raise HTTPException(status_code=404, detail="No comparable demo listings are available for that item.")
    rows.sort(key=lambda item: (item.price, item.business.name))
    prices = [item.price for item in rows]
    lowest, highest = min(prices), max(prices)
    return {
        "comparison_key": normalized,
        "item_name": rows[0].name,
        "items": [{**_item_json(item), "business": _business_json(item.business)} for item in rows],
        "lowest_price": str(lowest),
        "highest_price": str(highest),
        "difference": str(highest - lowest),
        "currency": rows[0].currency,
        "data_status": DEMO_STATUS,
        "notice": DEMO_WARNING,
        "comparison_note": "Items are grouped only by their explicit demo comparison key; confirm specifications with the merchant.",
    }


@router.get("/food/compare")
def food_compare(comparison_key: str = Query(min_length=1, max_length=80), session: Session = Depends(get_db)) -> dict[str, object]:
    return _compare(session, "food", comparison_key)


@router.get("/shopping/compare")
def shopping_compare(comparison_key: str = Query(min_length=1, max_length=80), session: Session = Depends(get_db)) -> dict[str, object]:
    return _compare(session, "shopping", comparison_key)


@router.get("/market/search")
def market_search(
    mode: Literal["food", "shopping", "all"] = "all",
    q: str = Query(default="", max_length=120),
    destination: str = Query(default="Jaipur", max_length=100),
    category: str | None = Query(default=None, max_length=48),
    price_level: str | None = Query(default=None, max_length=32),
    min_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_price: Decimal | None = Query(default=None, ge=0, max_digits=10, decimal_places=2),
    max_distance_km: float | None = Query(default=None, gt=0, le=100),
    availability: Availability = "all",
    dietary: Dietary = "all",
    sort_by: SortBy = "recommended",
    session: Session = Depends(get_db),
) -> dict[str, object]:
    if mode == "food":
        types: tuple[str | None, ...] = ("food",)
    elif mode == "shopping":
        types = ("shopping",)
    else:
        types = ("food", "shopping")
    rows: list[dict[str, object]] = []
    for business_type in types:
        selected_dietary: Dietary = dietary if business_type == "food" else "all"
        rows.extend(_filtered_businesses(session, business_type=business_type, destination=destination, q=q, category=category, price_level=price_level, min_price=min_price, max_price=max_price, max_distance_km=max_distance_km, availability=availability, dietary=selected_dietary, sort_by=sort_by))
    if sort_by == "nearest":
        rows.sort(key=lambda item: item["distance_km"] if isinstance(item["distance_km"], (float, int)) else float("inf"))
    elif sort_by == "lowest_price":
        rows.sort(key=lambda item: Decimal(str(item["starting_price"])) if item["starting_price"] else Decimal("Infinity"))
    elif sort_by == "highest_price":
        rows.sort(key=lambda item: Decimal(str(item["starting_price"])) if item["starting_price"] else Decimal("-Infinity"), reverse=True)
    elif sort_by == "most_available":
        rows.sort(key=lambda item: item["available_count"] if isinstance(item["available_count"], int) else 0, reverse=True)
    return _list_response(rows, destination)


@router.get("/market/nearby")
def market_nearby(
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    max_distance_km: float | None = Query(default=None, gt=0, le=100),
    category: str | None = Query(default=None, max_length=48),
    destination: str = Query(default="Jaipur", max_length=100),
    mode: Literal["food", "shopping", "all"] = "all",
    session: Session = Depends(get_db),
) -> dict[str, object]:
    if (latitude is None) != (longitude is None):
        raise HTTPException(status_code=422, detail="Latitude and longitude must be supplied together.")
    origin = (latitude, longitude) if latitude is not None and longitude is not None else JAIPUR_DEMO_ANCHOR
    business_type = None if mode == "all" else mode
    rows = _filtered_businesses(session, business_type=business_type, destination=destination, q="", category=category, price_level=None, min_price=None, max_price=None, max_distance_km=max_distance_km, availability="all", dietary="all", sort_by="nearest", origin=origin)
    response = _list_response(rows, destination)
    response["distance_disclosure"] = "Distances use approximate demonstration pin coordinates and may not match a real merchant or visitor location."
    return response


def _saved_json(saved: SavedPlace) -> dict[str, object]:
    return {"id": saved.id, "business": _business_json(saved.business), "business_id": saved.business_id, "trip_id": saved.trip_id, "saved_at": saved.saved_at.isoformat(), "data_status": saved.business.data_status}


@router.get("/market/saved")
def list_saved_places(principal: AccountPrincipal = Depends(require_account), session: Session = Depends(get_db)) -> dict[str, object]:
    user = _profile(session, principal)
    rows = session.scalars(select(SavedPlace).options(joinedload(SavedPlace.business)).where(SavedPlace.user_id == user.id).order_by(SavedPlace.saved_at.desc()).limit(100)).unique().all()
    return {"items": [_saved_json(row) for row in rows], "count": len(rows)}


@router.post("/market/save")
def save_market_place(payload: SaveMarketPlaceInput, principal: AccountPrincipal = Depends(require_account), session: Session = Depends(get_db)) -> dict[str, object]:
    user = _profile(session, principal)
    business = session.get(MarketBusiness, payload.business_id)
    if business is None or business.business_type != payload.mode:
        raise HTTPException(status_code=404, detail="Market listing not found.")
    trip_id = str(payload.trip_id) if payload.trip_id else None
    if trip_id is not None:
        owned_trip = session.scalar(select(Trip.id).where(Trip.id == trip_id, Trip.owner_id == user.id))
        if owned_trip is None:
            raise HTTPException(status_code=404, detail="Trip not found.")
    statement = select(SavedPlace).options(joinedload(SavedPlace.business)).where(
        SavedPlace.user_id == user.id,
        SavedPlace.business_id == business.id,
        SavedPlace.trip_id.is_(None) if trip_id is None else SavedPlace.trip_id == trip_id,
    )
    existing = session.scalar(statement)
    if existing is not None:
        return {"saved": _saved_json(existing), "created": False, "message": "This listing is already saved."}
    saved_id = str(uuid5(NAMESPACE_URL, f"yatramind:saved:{user.id}:{trip_id or 'favourites'}:{business.id}"))
    saved = SavedPlace(id=saved_id, user_id=user.id, business_id=business.id, trip_id=trip_id)
    session.add(saved)
    session.commit()
    session.refresh(saved)
    return {"saved": _saved_json(saved), "created": True, "message": "Demo market listing saved to your account."}


@router.delete("/market/saved/{saved_place_id}", status_code=204)
def delete_saved_place(saved_place_id: UUID, principal: AccountPrincipal = Depends(require_account), session: Session = Depends(get_db)) -> Response:
    user = _profile(session, principal)
    saved = session.scalar(select(SavedPlace).where(SavedPlace.id == str(saved_place_id), SavedPlace.user_id == user.id))
    if saved is None:
        raise HTTPException(status_code=404, detail="Saved place not found.")
    session.delete(saved)
    session.commit()
    return Response(status_code=204)
