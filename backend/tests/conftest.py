import os
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool


def _configured_database_url() -> str | None:
    environment_url = os.environ.get("DATABASE_URL")
    if environment_url:
        return environment_url

    env_file = Path(__file__).resolve().parents[1] / ".env"
    if not env_file.exists():
        return None

    for line in env_file.read_text().splitlines():
        if line.strip() and not line.startswith("#") and "=" in line:
            key, value = line.strip().split("=", 1)
            if key == "DATABASE_URL":
                return value.strip().strip("\"'")
    return None


TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "sqlite://")
CONFIGURED_DATABASE_URL = _configured_database_url()

if TEST_DATABASE_URL == CONFIGURED_DATABASE_URL:
    raise RuntimeError(
        "TEST_DATABASE_URL must point to a dedicated test database, not DATABASE_URL"
    )

os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["JWT_SECRET_KEY"] = os.environ.get(
    "TEST_JWT_SECRET_KEY",
    "event-ticket-booking-tests-only-secret",
)


@pytest.fixture(scope="session")
def db_engine():
    engine_options = {}
    if TEST_DATABASE_URL in {"sqlite://", "sqlite:///:memory:"}:
        engine_options = {
            "connect_args": {"check_same_thread": False},
            "poolclass": StaticPool,
        }

    engine = create_engine(TEST_DATABASE_URL, **engine_options)
    yield engine
    engine.dispose()
