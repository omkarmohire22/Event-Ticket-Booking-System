import os
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.pool import StaticPool


def _database_identity(
    database_url: str,
) -> tuple[str, str, int | None, str] | tuple[str, str] | None:
    url = make_url(database_url)
    backend = url.get_backend_name()
    if backend == "sqlite":
        if url.database in {None, "", ":memory:"}:
            return None
        return backend, str(Path(url.database).resolve())

    default_ports = {"postgresql": 5432, "mysql": 3306}
    host = (url.host or "").casefold().rstrip(".")
    if host in {"localhost", "127.0.0.1", "::1"}:
        host = "localhost"
    return (
        backend,
        host,
        url.port or default_ports.get(backend),
        url.database or "",
    )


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

if CONFIGURED_DATABASE_URL is not None:
    test_database_identity = _database_identity(TEST_DATABASE_URL)
    configured_database_identity = _database_identity(CONFIGURED_DATABASE_URL)
else:
    test_database_identity = configured_database_identity = None

if test_database_identity is not None and test_database_identity == configured_database_identity:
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
