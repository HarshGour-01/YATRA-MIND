from __future__ import annotations

import json
import os
from collections.abc import Generator
from functools import lru_cache

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    pass


def _database_connection() -> tuple[URL, dict[str, object]]:
    raw_url = os.getenv("DATABASE_URL", "").strip()
    if not raw_url:
        raise RuntimeError("DATABASE_URL is not configured")
    parsed = make_url(raw_url)
    query = dict(parsed.query)
    raw_ssl = query.pop("ssl", None)
    try:
        platform_ssl = json.loads(raw_ssl) if isinstance(raw_ssl, str) else raw_ssl
    except json.JSONDecodeError:
        platform_ssl = None

    connect_args: dict[str, object] = {"connect_timeout": 8}
    if isinstance(platform_ssl, dict) and isinstance(platform_ssl.get("rejectUnauthorized"), bool):
        # Managed MySQL supplies a Node-style TLS query. PyMySQL expects a Python SSL options dict.
        connect_args["ssl"] = {
            "verify_mode": "required" if platform_ssl["rejectUnauthorized"] else "none"
        }
    elif isinstance(platform_ssl, dict):
        connect_args["ssl"] = platform_ssl
    elif raw_ssl:
        raise RuntimeError("The configured MySQL TLS options are not supported by the PyMySQL adapter")

    if parsed.drivername in {"mysql", "mysql+pymysql"}:
        parsed = parsed.set(drivername="mysql+pymysql", query=query)
    elif parsed.drivername not in {"sqlite", "sqlite+pysqlite"}:
        raise RuntimeError("DATABASE_URL must use MySQL-compatible or SQLite syntax")
    return parsed, connect_args


@lru_cache(maxsize=1)
def get_engine():
    url, connect_args = _database_connection()
    return create_engine(url, connect_args=connect_args, pool_pre_ping=True, pool_recycle=280)


@lru_cache(maxsize=1)
def get_session_factory():
    return sessionmaker(bind=get_engine(), autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    try:
        session = get_session_factory()()
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Account storage is unavailable. Please retry shortly.") from exc
    try:
        yield session
    finally:
        session.close()
