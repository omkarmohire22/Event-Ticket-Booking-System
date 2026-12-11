import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.models import User
from app.config.database import get_db
from app.main import app


@pytest.fixture
def auth_client():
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
    with TestClient(app) as client:
        yield client, engine
    app.dependency_overrides.clear()


def test_successful_registration(auth_client):
    client, engine = auth_client
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "StrongPassword@123",
        },
    )

    assert response.status_code == 201
    assert response.json()["user"]["role"] == "USER"
    assert "password" not in response.json()["user"]
    assert "password_hash" not in response.json()["user"]

    with Session(engine) as db:
        user = db.scalar(select(User).where(User.email == "test@example.com"))
        assert user is not None
        assert user.password_hash.startswith("$argon2")


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "test@example.com", "password": "StrongPassword@123"},
        {"name": "Test User", "email": "invalid", "password": "StrongPassword@123"},
        {"name": "Test User", "email": "test@example.com"},
        {"name": "Test User", "email": "test@example.com", "password": "weak"},
    ],
)
def test_registration_validation(auth_client, payload):
    client, _ = auth_client
    assert client.post("/api/auth/register", json=payload).status_code == 422


def test_duplicate_registration(auth_client):
    client, _ = auth_client
    payload = {
        "name": "Test User",
        "email": "test@example.com",
        "password": "StrongPassword@123",
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 409


def test_public_registration_cannot_assign_admin(auth_client):
    client, _ = auth_client
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "StrongPassword@123",
            "role": "ADMIN",
        },
    )
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "USER"
