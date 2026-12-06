from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from sqlalchemy import text

from .database import get_engine

LOCK_NAME = "yatramind_schema_migration_v1"


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    engine = get_engine()
    with engine.connect() as connection:
        acquired = connection.execute(text("SELECT GET_LOCK(:name, 60)"), {"name": LOCK_NAME}).scalar()
        if acquired != 1:
            raise RuntimeError("Could not acquire the YatraMind migration lock within 60 seconds")
        try:
            subprocess.run(
                ["alembic", "-c", str(root / "backend" / "alembic.ini"), "upgrade", "head"],
                cwd=root,
                check=True,
            )
        finally:
            connection.execute(text("SELECT RELEASE_LOCK(:name)"), {"name": LOCK_NAME})
            connection.commit()
    engine.dispose()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Migration failed ({type(exc).__name__}). No user data was intentionally deleted.", file=sys.stderr)
        raise
