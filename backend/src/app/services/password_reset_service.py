import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config.settings import settings
from app.db.models import PasswordResetCode
from app.errors import AppError
from app.repositories.auth_repository import get_user_by_email
from app.services.email_service import (
    EmailDeliveryError,
    ensure_password_reset_email_configured,
    send_password_reset_code,
)
from app.utils.security import get_password_hash


class InvalidResetCodeError(AppError):
    status_code = 400
    detail = "The verification code is invalid or expired."


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def _code_hash(email: str, code: str) -> str:
    secret = settings.jwt_secret_key.get_secret_value().encode("utf-8")
    message = f"{email}:{code}".encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def request_password_reset(db: Session, email: str) -> None:
    ensure_password_reset_email_configured()
    user = get_user_by_email(db, email)
    if user is None or user.role != "USER":
        return

    now = datetime.now(timezone.utc)
    reset_code = db.scalar(
        select(PasswordResetCode).where(PasswordResetCode.user_id == user.id).with_for_update()
    )
    if (
        reset_code is not None
        and reset_code.used_at is None
        and _utc(reset_code.created_at)
        > now - timedelta(seconds=settings.password_reset_resend_cooldown_seconds)
    ):
        return

    code = f"{secrets.randbelow(1_000_000):06d}"
    expires_in_minutes = settings.password_reset_code_expire_minutes
    if reset_code is None:
        reset_code = PasswordResetCode(
            user_id=user.id,
            code_hash=_code_hash(email, code),
            attempts=0,
            expires_at=now + timedelta(minutes=expires_in_minutes),
            created_at=now,
        )
        db.add(reset_code)
    else:
        reset_code.code_hash = _code_hash(email, code)
        reset_code.attempts = 0
        reset_code.expires_at = now + timedelta(minutes=expires_in_minutes)
        reset_code.created_at = now
        reset_code.used_at = None
    db.commit()

    try:
        send_password_reset_code(email, code, expires_in_minutes)
    except EmailDeliveryError:
        reset_code.used_at = datetime.now(timezone.utc)
        db.commit()
        raise


def reset_password(
    db: Session,
    email: str,
    code: str,
    new_password: str,
) -> None:
    user = get_user_by_email(db, email)
    if user is None or user.role != "USER":
        raise InvalidResetCodeError

    reset_code = db.scalar(
        select(PasswordResetCode).where(PasswordResetCode.user_id == user.id).with_for_update()
    )
    now = datetime.now(timezone.utc)
    if (
        reset_code is None
        or reset_code.used_at is not None
        or _utc(reset_code.expires_at) <= now
        or reset_code.attempts >= settings.password_reset_max_attempts
    ):
        if reset_code is not None and reset_code.used_at is None:
            reset_code.used_at = now
            db.commit()
        raise InvalidResetCodeError

    if not hmac.compare_digest(reset_code.code_hash, _code_hash(email, code)):
        reset_code.attempts += 1
        db.commit()
        raise InvalidResetCodeError

    user.password_hash = get_password_hash(new_password)
    reset_code.used_at = now
    db.commit()
