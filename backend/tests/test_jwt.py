from datetime import timedelta

from jwt import InvalidTokenError
import pytest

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
