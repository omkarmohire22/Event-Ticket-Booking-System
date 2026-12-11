from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import get_password_hash, verify_password
from app.db.models import User
from app.schemas.auth import LoginRequest, RegisterRequest


class DuplicateEmailError(Exception):
    pass


def register_user(db: Session, request: RegisterRequest) -> User:
    existing = db.scalar(select(User).where(User.email == str(request.email)))
    if existing is not None:
        raise DuplicateEmailError

    user = User(
        name=request.name,
        email=str(request.email),
        password_hash=get_password_hash(request.password),
        role="USER",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise
    db.refresh(user)
    return user


def authenticate_user(db: Session, request: LoginRequest) -> User | None:
    user = db.scalar(select(User).where(User.email == str(request.email)))
    if user is None:
        return None
    if not verify_password(request.password, user.password_hash):
        return None
    return user
