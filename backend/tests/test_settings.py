import pytest
from pydantic import SecretStr, ValidationError

from app.config.settings import Settings


def test_jwt_secret_is_required(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="sqlite://")


def test_jwt_secret_must_be_at_least_32_characters():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            database_url="sqlite://",
            jwt_secret_key="short-secret",
        )


def test_invalid_jwt_secret_is_not_echoed_in_validation_error():
    secret = "fake-short-secret"
    with pytest.raises(ValidationError) as error:
        Settings(
            _env_file=None,
            database_url="sqlite://",
            jwt_secret_key=secret,
        )

    assert secret not in str(error.value)


def test_jwt_algorithm_is_restricted_to_hs256():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            database_url="sqlite://",
            jwt_secret_key="event-ticket-booking-valid-test-secret",
            jwt_algorithm="none",
        )


def test_valid_jwt_secret_is_stored_as_secret():
    settings = Settings(
        _env_file=None,
        database_url="sqlite://",
        jwt_secret_key="event-ticket-booking-valid-test-secret",
    )

    assert isinstance(settings.jwt_secret_key, SecretStr)
    assert len(settings.jwt_secret_key.get_secret_value()) >= 32
