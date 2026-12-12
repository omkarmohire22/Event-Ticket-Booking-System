from datetime import timedelta

import jwt
from jwt import InvalidTokenError
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.config.database import get_db
from app.config.settings import settings
from app.db.base import Base
from app.db.models import User
from app.main import app
from app.utils.security import create_access_token, decode_access_token


def test_created_token_contains_user_identity():
    token = create_access_token(subject=42, role="USER")
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "USER"
    assert "exp" in payload


def test_expired_token_is_rejected():
    token = create_access_token(
        subject=42,
        role="USER",
        expires_delta=timedelta(seconds=-1),
    )
    with pytest.raises(InvalidTokenError):
        decode_access_token(token)


def test_token_with_incorrect_signature_is_rejected():
    token = jwt.encode(
        {"sub": "42", "role": "USER", "exp": 9999999999},
        "different-secret-that-is-at-least-32-characters",
        algorithm="HS256",
    )

    with pytest.raises(InvalidTokenError):
        decode_access_token(token)


def test_malformed_token_is_rejected():
    with pytest.raises(InvalidTokenError):
        decode_access_token("not-a-jwt")


def test_missing_user_id_is_rejected_by_current_user_dependency():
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
    token = jwt.encode(
        {"role": "USER", "exp": 9999999999},
        settings.jwt_secret_key.get_secret_value(),
        algorithm="HS256",
    )
    try:
        with TestClient(app) as client:
            response = client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 401
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_deleted_user_is_rejected_after_valid_token_was_created():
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
            name="Deleted User",
            email="deleted@example.com",
            password_hash="unused",
            role="USER",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = create_access_token(user.id, "USER")
        db.delete(user)
        db.commit()

    try:
        with TestClient(app) as client:
            response = client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 401
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
