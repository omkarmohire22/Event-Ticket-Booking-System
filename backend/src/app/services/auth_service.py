from typing import Literal

from sqlalchemy.orm import Session

from app.db.models import User
from app.errors import AppError
from app.repositories.auth_repository import get_user_by_email, save_user
from app.schemas.auth import LoginRequest, RegisterRequest
from app.utils.security import get_password_hash, verify_password


class DuplicateEmailError(AppError):
    status_code = 409
    detail = "Email address is already registered"


class AdminBootstrapConflictError(AppError):
    status_code = 409
    detail = "The bootstrap email already belongs to a non-admin account"


def _save_user(
    db: Session,
    request: RegisterRequest,
    role: Literal["USER", "ADMIN"],
) -> User:
    email = str(request.email)
    user = User(
        name=request.name,
        email=email,
        password_hash=get_password_hash(request.password),
        role=role,
    )
    return save_user(db, user)


def register_user(db: Session, request: RegisterRequest) -> User:
    if get_user_by_email(db, str(request.email)) is not None:
        raise DuplicateEmailError
    return _save_user(db, request, "USER")


def bootstrap_admin_user(db: Session, request: RegisterRequest) -> tuple[User, bool]:
    existing = get_user_by_email(db, str(request.email))
    if existing is not None:
        if existing.role == "ADMIN":
            return existing, False
        raise AdminBootstrapConflictError

    return _save_user(db, request, "ADMIN"), True


def authenticate_user(db: Session, request: LoginRequest) -> User | None:
    user = get_user_by_email(db, str(request.email))
    if user is None:
        return None
    if not verify_password(request.password, user.password_hash):
        return None
    return user
