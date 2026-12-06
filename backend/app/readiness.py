from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import text

from .database import get_engine

CURRENT_SCHEMA_REVISION = "0003_market_explorer"


def verify_readiness() -> None:
    try:
        with get_engine().connect() as connection:
            connection.execute(text("SELECT 1"))
            revision = connection.execute(text("SELECT version_num FROM alembic_version LIMIT 1")).scalar_one_or_none()
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Account database is unavailable or not yet migrated.") from exc
    if revision != CURRENT_SCHEMA_REVISION:
        raise HTTPException(status_code=503, detail="The YatraMind account database migration is not current.")
