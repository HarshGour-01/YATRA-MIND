from __future__ import annotations

import json
import os
import tempfile
import threading
from collections.abc import Generator
from functools import lru_cache
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    pass


_demo_init_lock = threading.Lock()


def _demo_sqlite_fallback_enabled() -> bool:
    return bool(os.getenv("VERCEL")) or os.getenv("YATRAMIND_DEMO_SQLITE") == "1"


def _database_connection() -> tuple[URL, dict[str, object], bool]:
    raw_url = os.getenv("DATABASE_URL", "").strip()
    if not raw_url:
        if _demo_sqlite_fallback_enabled():
            db_path = Path(tempfile.gettempdir()) / "yatramind_demo.db"
            return make_url(f"sqlite+pysqlite:///{db_path.as_posix()}"), {"check_same_thread": False}, True
        raise RuntimeError("DATABASE_URL is not configured")
    parsed = make_url(raw_url)
    query = dict(parsed.query)
    raw_ssl = query.pop("ssl", None)
    try:
        platform_ssl = json.loads(raw_ssl) if isinstance(raw_ssl, str) else raw_ssl
    except json.JSONDecodeError:
        platform_ssl = None

    if parsed.drivername in {"mysql", "mysql+pymysql"}:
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
        parsed = parsed.set(drivername="mysql+pymysql", query=query)
        return parsed, connect_args, False

    if parsed.drivername in {"sqlite", "sqlite+pysqlite"}:
        return parsed, {"check_same_thread": False}, False

    raise RuntimeError("DATABASE_URL must use MySQL-compatible or SQLite syntax")


def _init_demo_sqlite(engine) -> None:
    with _demo_init_lock:
        from . import models  # noqa: F401
        from .market_seed import seed_jaipur_market
        from .readiness import CURRENT_SCHEMA_REVISION

        Base.metadata.create_all(engine)
        with engine.begin() as connection:
            connection.execute(text("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL PRIMARY KEY)"))
            existing = connection.execute(text("SELECT version_num FROM alembic_version LIMIT 1")).scalar_one_or_none()
            if existing is None:
                connection.execute(
                    text("INSERT INTO alembic_version (version_num) VALUES (:rev)"),
                    {"rev": CURRENT_SCHEMA_REVISION},
                )
        factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
        with factory() as session:
            seed_jaipur_market(session)


@lru_cache(maxsize=1)
def get_engine():
    url, connect_args, is_demo_fallback = _database_connection()
    if url.drivername.startswith("sqlite"):
        engine = create_engine(url, connect_args=connect_args)

        @event.listens_for(engine, "connect")
        def _enable_sqlite_foreign_keys(dbapi_connection, _record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        if is_demo_fallback:
            _init_demo_sqlite(engine)
        return engine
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
