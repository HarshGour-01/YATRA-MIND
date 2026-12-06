from __future__ import annotations

import math
import os
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException, Query, Request

router = APIRouter(prefix="/api/v1/weather", tags=["weather"])

_OPENWEATHER_GEO = "https://api.openweathermap.org/geo/1.0/direct"
_OPENWEATHER_CURRENT = "https://api.openweathermap.org/data/2.5/weather"
_RATE_WINDOW_SECONDS = 3600.0
_RATE_LIMIT = 30
_rate_lock = threading.Lock()
_rate_events: dict[str, deque[float]] = defaultdict(deque)


class WeatherProviderError(Exception):
    def __init__(self, status_code: int, public_message: str):
        self.status_code = status_code
        self.public_message = public_message
        super().__init__(public_message)


def _validate_city(city: str) -> str:
    city = city.strip()
    if len(city) < 2 or len(city) > 80 or any(ord(char) < 32 for char in city):
        raise WeatherProviderError(422, "Enter a destination between 2 and 80 characters.")
    return city


def _check_rate_limit(client_key: str) -> None:
    now = time.monotonic()
    with _rate_lock:
        events = _rate_events[client_key]
        while events and now - events[0] > _RATE_WINDOW_SECONDS:
            events.popleft()
        if len(events) >= _RATE_LIMIT:
            raise WeatherProviderError(429, "Too many weather lookups. Please try again later.")
        events.append(now)
        if not events:
            _rate_events.pop(client_key, None)


def _number(value: Any, name: str) -> float:
    if isinstance(value, bool):
        raise ValueError(name)
    result = float(value)
    if not math.isfinite(result):
        raise ValueError(name)
    return result


def fetch_current_weather(city: str, api_key: str | None = None) -> dict[str, object]:
    """Resolve one city and fetch current conditions. Never logs or returns the API key."""
    query = _validate_city(city)
    key = api_key or os.getenv("OPENWEATHER_API_KEY", "")
    if not key:
        raise WeatherProviderError(503, "Live weather is not configured for this deployment yet.")

    try:
        with httpx.Client(timeout=httpx.Timeout(6.0, connect=3.0), follow_redirects=False) as client:
            geo_response = client.get(_OPENWEATHER_GEO, params={"q": query, "limit": 1, "appid": key})
            geo_response.raise_for_status()
            geo_body = geo_response.json()
            if not isinstance(geo_body, list) or not geo_body:
                raise WeatherProviderError(404, "No matching weather location was found.")
            location = geo_body[0]
            if not isinstance(location, dict):
                raise ValueError("invalid geocoding response")
            lat = _number(location.get("lat"), "lat")
            lon = _number(location.get("lon"), "lon")
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ValueError("coordinates")

            weather_response = client.get(
                _OPENWEATHER_CURRENT,
                params={"lat": lat, "lon": lon, "appid": key, "units": "metric"},
            )
            weather_response.raise_for_status()
            body = weather_response.json()
        if not isinstance(body, dict) or not isinstance(body.get("main"), dict):
            raise ValueError("invalid current weather response")
        conditions = body.get("weather")
        if not isinstance(conditions, list) or not conditions or not isinstance(conditions[0], dict):
            raise ValueError("missing weather conditions")
        main = body["main"]
        observed_epoch = body.get("dt")
        if not isinstance(observed_epoch, (int, float)) or isinstance(observed_epoch, bool):
            raise ValueError("missing observation time")
        observed_at = datetime.fromtimestamp(observed_epoch, tz=timezone.utc)
        fetch_time = datetime.now(timezone.utc)
        city_name = location.get("name") or body.get("name") or query
        country = location.get("country") or (body.get("sys") or {}).get("country")
        result: dict[str, object] = {
            "data_status": "LIVE",
            "source": "OpenWeather Current Weather API",
            "city": str(city_name)[:100],
            "state": str(location.get("state"))[:100] if location.get("state") else None,
            "country": str(country)[:3] if country else None,
            "latitude": lat,
            "longitude": lon,
            "description": str(conditions[0].get("description", "Conditions unavailable"))[:120],
            "temperature_c": _number(main.get("temp"), "temperature"),
            "feels_like_c": _number(main.get("feels_like", main.get("temp")), "feels_like"),
            "humidity_percent": int(main["humidity"]) if main.get("humidity") is not None else None,
            "wind_speed_m_s": _number((body.get("wind") or {}).get("speed", 0), "wind_speed"),
            "observed_at": observed_at.isoformat(),
            "fetched_at": fetch_time.isoformat(),
        }
        if result["humidity_percent"] is not None and not 0 <= int(result["humidity_percent"]) <= 100:
            raise ValueError("humidity")
        return result
    except WeatherProviderError:
        raise
    except httpx.TimeoutException as exc:
        raise WeatherProviderError(504, "The live weather provider timed out. Please retry shortly.") from exc
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        if code == 404:
            raise WeatherProviderError(404, "No matching weather location was found.") from exc
        raise WeatherProviderError(503, "The live weather provider could not return conditions. Please retry later.") from exc
    except (httpx.HTTPError, ValueError, TypeError, KeyError, OverflowError) as exc:
        raise WeatherProviderError(503, "The live weather provider returned an unavailable response. Please retry later.") from exc


@router.get("/current")
def current_weather(
    request: Request,
    city: str = Query(min_length=2, max_length=80),
) -> dict[str, object]:
    client_key = request.client.host if request.client else "unknown"
    try:
        _check_rate_limit(client_key)
        return fetch_current_weather(city)
    except WeatherProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.public_message) from exc
