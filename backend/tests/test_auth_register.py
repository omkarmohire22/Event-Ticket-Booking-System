import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.models import User
from app.config.database import get_db
from app.main import app
from app.schemas.auth import RegisterRequest
from app.services.auth_service import (
    AdminBootstrapConflictError,
    bootstrap_admin_user,
)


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
    try:
        with TestClient(app) as client:
            yield client, engine
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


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


def test_registration_email_is_normalized(auth_client):
    client, engine = auth_client
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Normalized User",
            "email": "  Normalized@Example.COM ",
            "password": "StrongPassword@123",
        },
    )

    assert response.status_code == 201
    assert response.json()["user"]["email"] == "normalized@example.com"

    with Session(engine) as db:
        user = db.scalar(
            select(User).where(User.email == "normalized@example.com")
        )
        assert user is not None


def test_admin_bootstrap_creates_admin_once_and_does_not_reset_credentials(auth_client):
    _, engine = auth_client
    request = RegisterRequest(
        name="Administrator",
        email="bootstrap@example.com",
        password="StrongPassword@123",
    )

    with Session(engine) as db:
        admin, created = bootstrap_admin_user(db, request)
        password_hash = admin.password_hash

    assert created is True
    assert admin.role == "ADMIN"
    assert admin.password_hash.startswith("$argon2")

    repeated_request = RegisterRequest(
        name="Administrator",
        email="bootstrap@example.com",
        password="DifferentPassword@456",
    )
    with Session(engine) as db:
        existing_admin, created = bootstrap_admin_user(db, repeated_request)

    assert created is False
    assert existing_admin.id == admin.id
    assert existing_admin.password_hash == password_hash


def test_admin_bootstrap_does_not_promote_existing_user(auth_client):
    client, engine = auth_client
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Existing User",
            "email": "existing@example.com",
            "password": "StrongPassword@123",
        },
    )
    assert response.status_code == 201

    request = RegisterRequest(
        name="Administrator",
        email="existing@example.com",
        password="DifferentPassword@456",
    )
    with Session(engine) as db:
        with pytest.raises(AdminBootstrapConflictError):
            bootstrap_admin_user(db, request)
        user = db.scalar(select(User).where(User.email == "existing@example.com"))

    assert user is not None
    assert user.role == "USER"
