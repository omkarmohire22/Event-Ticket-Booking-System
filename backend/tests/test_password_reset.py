from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.config.database import get_db
from app.db.base import Base
from app.db.models import PasswordResetCode, User
from app.main import app
from app.utils.security import get_password_hash, verify_password


@pytest.fixture
def reset_client(monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as db:
            yield db

    sent_codes: dict[str, str] = {}

    def capture_email(email: str, code: str, _expires_in_minutes: int) -> None:
        sent_codes[email] = code

    monkeypatch.setattr(
        "app.services.password_reset_service.ensure_password_reset_email_configured",
        lambda: None,
    )
    monkeypatch.setattr(
        "app.services.password_reset_service.send_password_reset_code",
        capture_email,
    )
    app.dependency_overrides[get_db] = override_get_db
    with Session(engine) as db:
        db.add_all(
            [
                User(
                    name="Reset User",
                    email="reset@example.com",
                    password_hash=get_password_hash("OldPassword@123"),
                    role="USER",
                ),
                User(
                    name="Reset Admin",
                    email="admin-reset@example.com",
                    password_hash=get_password_hash("AdminPassword@123"),
                    role="ADMIN",
                ),
            ]
        )
        db.commit()

    try:
        with TestClient(app) as client:
            yield client, engine, sent_codes
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _request_code(client: TestClient, email: str) -> dict[str, str]:
    response = client.post("/api/auth/forgot-password", json={"email": email})
    assert response.status_code == 202
    return response.json()


def test_email_code_resets_user_password_and_is_not_returned_by_api(reset_client):
    client, engine, sent_codes = reset_client
    response = _request_code(client, "reset@example.com")
    assert response == {
        "message": (
            "If a USER account exists for this email, a verification code has been sent."
        )
    }
    code = sent_codes["reset@example.com"]
    assert code not in str(response)

    reset = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": code,
            "new_password": "NewPassword@456",
        },
    )
    assert reset.status_code == 200
    login = client.post(
        "/api/auth/login",
        json={"email": "reset@example.com", "password": "NewPassword@456"},
    )
    assert login.status_code == 200

    with Session(engine) as db:
        user = db.scalar(select(User).where(User.email == "reset@example.com"))
        reset_code = db.scalar(select(PasswordResetCode))
        assert verify_password("NewPassword@456", user.password_hash)
        assert reset_code.used_at is not None


def test_unknown_and_admin_accounts_get_generic_request_response(reset_client):
    client, engine, sent_codes = reset_client
    unknown = _request_code(client, "unknown@example.com")
    admin = _request_code(client, "admin-reset@example.com")

    assert unknown == admin
    assert sent_codes == {}

    rejected = client.post(
        "/api/auth/reset-password",
        json={
            "email": "admin-reset@example.com",
            "verification_code": "123456",
            "new_password": "AdminNewPassword@456",
        },
    )
    assert rejected.status_code == 400
    admin_login = client.post(
        "/api/auth/login",
        json={
            "email": "admin-reset@example.com",
            "password": "AdminPassword@123",
        },
    )
    assert admin_login.status_code == 200
    with Session(engine) as db:
        admin = db.scalar(select(User).where(User.email == "admin-reset@example.com"))
        assert verify_password("AdminPassword@123", admin.password_hash)


def test_invalid_code_attempts_are_limited_and_valid_code_is_single_use(reset_client):
    client, _, sent_codes = reset_client
    _request_code(client, "reset@example.com")
    code = sent_codes["reset@example.com"]
    incorrect = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": "000000" if code != "000000" else "000001",
            "new_password": "NewPassword@456",
        },
    )
    assert incorrect.status_code == 400

    valid = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": code,
            "new_password": "NewPassword@456",
        },
    )
    reused = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": code,
            "new_password": "AnotherPassword@789",
        },
    )
    assert valid.status_code == 200
    assert reused.status_code == 400


def test_reset_code_locks_after_maximum_invalid_attempts(reset_client):
    client, _, sent_codes = reset_client
    _request_code(client, "reset@example.com")
    code = sent_codes["reset@example.com"]
    wrong_code = "000000" if code != "000000" else "000001"

    for _ in range(5):
        response = client.post(
            "/api/auth/reset-password",
            json={
                "email": "reset@example.com",
                "verification_code": wrong_code,
                "new_password": "NewPassword@456",
            },
        )
        assert response.status_code == 400

    locked = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": code,
            "new_password": "NewPassword@456",
        },
    )
    assert locked.status_code == 400


def test_email_delivery_failure_is_reported_and_code_is_invalidated(
    reset_client,
    monkeypatch,
):
    from app.services.email_service import EmailDeliveryError

    client, engine, _ = reset_client

    def fail_delivery(*_args):
        raise EmailDeliveryError

    monkeypatch.setattr(
        "app.services.password_reset_service.send_password_reset_code",
        fail_delivery,
    )
    response = client.post(
        "/api/auth/forgot-password",
        json={"email": "reset@example.com"},
    )
    assert response.status_code == 503

    with Session(engine) as db:
        reset_code = db.scalar(select(PasswordResetCode))
        assert reset_code.used_at is not None


def test_missing_smtp_configuration_returns_actionable_error(reset_client, monkeypatch):
    from app.services.email_service import EmailConfigurationError

    client, engine, _ = reset_client

    def reject_request():
        raise EmailConfigurationError

    monkeypatch.setattr(
        "app.services.password_reset_service.ensure_password_reset_email_configured",
        reject_request,
    )
    response = client.post(
        "/api/auth/forgot-password",
        json={"email": "reset@example.com"},
    )
    assert response.status_code == 503
    assert "SMTP_HOST" in response.json()["detail"]

    with Session(engine) as db:
        assert db.scalar(select(PasswordResetCode)) is None


def test_expired_code_and_invalid_password_are_rejected(reset_client):
    client, engine, sent_codes = reset_client
    _request_code(client, "reset@example.com")
    with Session(engine) as db:
        reset_code = db.scalar(select(PasswordResetCode))
        reset_code.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()

    expired = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": sent_codes["reset@example.com"],
            "new_password": "NewPassword@456",
        },
    )
    weak = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": "123456",
            "new_password": "weak",
        },
    )
    malformed_code = client.post(
        "/api/auth/reset-password",
        json={
            "email": "reset@example.com",
            "verification_code": "123",
            "new_password": "NewPassword@456",
        },
    )
    assert expired.status_code == 400
    assert weak.status_code == 422
    assert malformed_code.status_code == 422
