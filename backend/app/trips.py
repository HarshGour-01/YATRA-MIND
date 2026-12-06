from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from .auth import AccountPrincipal, require_account
from .database import get_db
from .models import ItineraryItem, Trip, User, utc_now
from .schemas import ItineraryReplace, TripInput, TripPatch

router = APIRouter(prefix="/api/v1", tags=["accounts and trips"])


def _profile(session: Session, principal: AccountPrincipal) -> User:
    user = session.get(User, principal.open_id)
    if user is None:
        user = User(id=principal.open_id, provider=principal.provider, display_name=principal.name, email=principal.email)
        session.add(user)
    else:
        user.display_name = principal.name or user.display_name
        user.email = principal.email or user.email
        user.updated_at = utc_now()
    try:
        session.commit()
    except IntegrityError:
        # A concurrent first request may have won the unique stable openId insert.
        session.rollback()
        user = session.get(User, principal.open_id)
        if user is None:
            raise
        user.display_name = principal.name or user.display_name
        user.email = principal.email or user.email
        user.updated_at = utc_now()
        session.commit()
    session.refresh(user)
    return user


def _trip_query(owner_id: str):
    return select(Trip).where(Trip.owner_id == owner_id).options(selectinload(Trip.itinerary_items))


def _serialize_item(item: ItineraryItem) -> dict[str, object]:
    return {
        "id": item.id,
        "day_number": item.day_number,
        "sort_order": item.sort_order,
        "time_label": item.time_label,
        "title": item.title,
        "description": item.description,
        "location": item.location,
        "category": item.category,
        "estimated_cost": str(item.estimated_cost),
    }


def _serialize_trip(trip: Trip, include_items: bool = True) -> dict[str, object]:
    value: dict[str, object] = {
        "id": trip.id,
        "title": trip.title,
        "departure_city": trip.departure_city,
        "destination": trip.destination,
        "start_date": trip.start_date.isoformat() if trip.start_date else None,
        "end_date": trip.end_date.isoformat() if trip.end_date else None,
        "traveller_count": trip.traveller_count,
        "children_count": trip.children_count,
        "room_count": trip.room_count,
        "travel_type": trip.travel_type,
        "total_group_budget": str(trip.total_group_budget),
        "currency": trip.currency,
        "interests": trip.interests or [],
        "preferences": trip.preferences or {},
        "budget_categories": trip.budget_categories or {},
        "status": trip.status,
        "archived": trip.archived,
        "created_at": trip.created_at.isoformat() if trip.created_at else None,
        "updated_at": trip.updated_at.isoformat() if trip.updated_at else None,
    }
    if include_items:
        value["itinerary"] = [_serialize_item(item) for item in trip.itinerary_items]
    return value


def _owned_trip(session: Session, owner_id: str, trip_id: UUID) -> Trip:
    trip = session.scalar(_trip_query(owner_id).where(Trip.id == str(trip_id)))
    if trip is None:
        # Return the same result for absent and foreign-owned IDs to avoid leaking another account's records.
        raise HTTPException(status_code=404, detail="Trip not found.")
    return trip


@router.get("/auth/me")
def account_me(
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    return {"user": {"id": user.id, "name": user.display_name, "email": user.email, "provider": user.provider}}


@router.get("/trips")
def list_trips(
    include_archived: bool = Query(default=False),
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    statement = _trip_query(user.id).order_by(Trip.updated_at.desc()).limit(100)
    if not include_archived:
        statement = statement.where(Trip.archived.is_(False), Trip.status != "archived")
    trips = session.scalars(statement).all()
    return {"items": [_serialize_trip(trip) for trip in trips], "count": len(trips)}


@router.post("/trips", status_code=201)
def create_trip(
    payload: TripInput,
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    trip = Trip(
        owner_id=user.id,
        title=(payload.title or payload.destination).strip(),
        departure_city=payload.departure_city,
        destination=payload.destination,
        start_date=payload.start_date,
        end_date=payload.end_date,
        traveller_count=payload.traveller_count,
        children_count=payload.children_count,
        room_count=payload.room_count,
        travel_type=payload.travel_type,
        total_group_budget=payload.total_group_budget,
        currency=payload.currency,
        interests=payload.interests,
        preferences=payload.preferences,
        budget_categories={key: str(value) for key, value in payload.budget_categories.items()},
        status="draft",
    )
    session.add(trip)
    session.commit()
    return {"trip": _serialize_trip(trip)}


@router.get("/trips/{trip_id}")
def get_trip(
    trip_id: UUID,
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    trip = _owned_trip(session, user.id, trip_id)
    return {"trip": _serialize_trip(trip)}


@router.patch("/trips/{trip_id}")
def update_trip(
    trip_id: UUID,
    payload: TripPatch,
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    trip = _owned_trip(session, user.id, trip_id)
    changes = payload.model_dump(exclude_unset=True)
    for key, value in changes.items():
        if key == "budget_categories" and value is not None:
            value = {category: str(amount) for category, amount in value.items()}
        if key == "interests" and value is not None:
            value = list(dict.fromkeys(item.strip() for item in value if item.strip()))
        if value is not None or key in {"departure_city", "start_date", "end_date"}:
            setattr(trip, key, value)
    if trip.start_date and trip.end_date and trip.end_date < trip.start_date:
        raise HTTPException(status_code=422, detail="Return date must be after the departure date.")
    trip.archived = trip.status == "archived"
    trip.updated_at = utc_now()
    session.commit()
    session.refresh(trip)
    return {"trip": _serialize_trip(trip)}


@router.delete("/trips/{trip_id}", status_code=204)
def delete_trip(
    trip_id: UUID,
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> Response:
    user = _profile(session, principal)
    trip = _owned_trip(session, user.id, trip_id)
    session.delete(trip)
    session.commit()
    return Response(status_code=204)


@router.put("/trips/{trip_id}/itinerary")
def replace_itinerary(
    trip_id: UUID,
    payload: ItineraryReplace,
    principal: AccountPrincipal = Depends(require_account),
    session: Session = Depends(get_db),
) -> dict[str, object]:
    user = _profile(session, principal)
    trip = _owned_trip(session, user.id, trip_id)
    # Replacement is limited to this verified owner's itinerary; no other trip can be touched.
    trip.itinerary_items.clear()
    for item in payload.items:
        trip.itinerary_items.append(ItineraryItem(**item.model_dump()))
    trip.updated_at = utc_now()
    session.commit()
    session.refresh(trip)
    return {"items": [_serialize_item(item) for item in trip.itinerary_items], "count": len(trip.itinerary_items)}
