from sqlalchemy.orm import Session

from app.db.models import User
from app.errors import AppError
from app.repositories.auth_repository import get_user_by_email, save_user
from app.schemas.auth import LoginRequest, RegisterRequest
from app.utils.security import get_password_hash, verify_password


class DuplicateEmailError(AppError):
    status_code = 409
    detail = "Email address is already registered"


def register_user(db: Session, request: RegisterRequest) -> User:
    email = str(request.email)
    existing = get_user_by_email(db, email)
    if existing is not None:
        raise DuplicateEmailError

    user = User(
        name=request.name,
        email=email,
        password_hash=get_password_hash(request.password),
        role="USER",
    )
    return save_user(db, user)


def authenticate_user(db: Session, request: LoginRequest) -> User | None:
    user = get_user_by_email(db, str(request.email))
    if user is None:
        return None
    if not verify_password(request.password, user.password_hash):
        return None
    return user
