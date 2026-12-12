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
def authorization_client():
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
    with Session(engine) as db:
        user = User(
            name="User",
            email="user@example.com",
            password_hash="unused",
            role="USER",
        )
        admin = User(
            name="Admin",
            email="admin@example.com",
            password_hash="unused",
            role="ADMIN",
        )
        db.add_all([user, admin])
        db.commit()

    try:
        with TestClient(app) as client:
            yield client, engine
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_missing_and_invalid_jwt_are_rejected(authorization_client):
    client, _ = authorization_client
    assert client.get("/api/auth/me").status_code == 401
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer malformed-token"},
    )
    assert response.status_code == 401


def test_database_role_controls_admin_authorization(authorization_client):
    client, engine = authorization_client
    register_user = client.post(
        "/api/auth/register",
        json={
            "name": "Regular User",
            "email": "regular@example.com",
            "password": "StrongPassword@123",
        },
    )
    assert register_user.status_code == 201
    user_login = client.post(
        "/api/auth/login",
        json={
            "email": "regular@example.com",
            "password": "StrongPassword@123",
        },
    )
    user_token = user_login.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}
    assert client.get("/api/auth/me", headers=user_headers).status_code == 200
    assert client.get("/api/auth/admin", headers=user_headers).status_code == 403

    register_admin = client.post(
        "/api/auth/register",
        json={
            "name": "Admin User",
            "email": "admin-login@example.com",
            "password": "StrongPassword@123",
        },
    )
    assert register_admin.status_code == 201

    with Session(engine) as db:
        admin = db.scalar(select(User).where(User.email == "admin-login@example.com"))
        admin.role = "ADMIN"
        db.commit()
        db.refresh(admin)

    admin_login = client.post(
        "/api/auth/login",
        json={
            "email": "admin-login@example.com",
            "password": "StrongPassword@123",
        },
    )
    assert admin_login.status_code == 200
    admin_headers = {
        "Authorization": f"Bearer {admin_login.json()['access_token']}"
    }
    assert client.get("/api/auth/admin", headers=admin_headers).status_code == 200

