from pathlib import Path

import pytest
from sqlalchemy import create_engine


def _load_database_url() -> str:
    env_file = Path(__file__).resolve().parents[1] / ".env"
    for line in env_file.read_text().splitlines():
        if line.strip() and not line.startswith("#") and "=" in line:
            key, value = line.strip().split("=", 1)
            if key == "DATABASE_URL":
                return value
    raise RuntimeError("DATABASE_URL is missing from backend/.env")


@pytest.fixture(scope="session")
def db_engine():
    engine = create_engine(_load_database_url())
    yield engine
    engine.dispose()
