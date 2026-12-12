import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.config.database import get_db
from app.main import app
from app.config.settings import settings


@pytest.fixture
def login_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            client.post(
                "/api/auth/register",
                json={
                    "name": "Test User",
                    "email": "test@example.com",
                    "password": "StrongPassword@123",
                },
            )
            yield client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_successful_login(login_client):
    response = login_client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "StrongPassword@123"},
    )
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["access_token"]
    assert response.json()["expires_in"] == (
        settings.jwt_access_token_expire_minutes * 60
    )


@pytest.mark.parametrize(
    "credentials",
    [
        {"email": "test@example.com", "password": "WrongPassword@123"},
        {"email": "unknown@example.com", "password": "StrongPassword@123"},
    ],
)
def test_invalid_login_uses_generic_error(login_client, credentials):
    response = login_client.post("/api/auth/login", json=credentials)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"
