from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.settings import settings
from app.db.models import User
from app.middlewares.auth import get_current_user, require_admin
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.password_reset import ForgotPasswordRequest, ResetPasswordRequest
from app.schemas.user import UserResponse
from app.services.auth_service import (
    authenticate_user,
    register_user,
)
from app.services.password_reset_service import (
    request_password_reset,
    reset_password,
)
from app.utils.security import create_access_token

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    request: RegisterRequest,
    db: Session = Depends(get_db),
) -> dict[str, str | UserResponse]:
    try:
        user = register_user(db, request)
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email address is already registered",
        ) from None

    return {
        "message": "User registered successfully",
        "user": UserResponse.model_validate(user),
    }


@router.post("/login")
def login(
    request: LoginRequest,
    db: Session = Depends(get_db),
) -> dict[str, str | int | UserResponse]:
    user = authenticate_user(db, request)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    expires_in = settings.jwt_access_token_expire_minutes * 60
    access_token = create_access_token(subject=user.id, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": UserResponse.model_validate(user),
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.get("/admin")
def get_admin(current_user: User = Depends(require_admin)) -> dict[str, str]:
    return {"message": "Administrator access granted"}


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password_endpoint(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    request_password_reset(db, str(request.email))
    return {
        "message": "If a USER account exists for this email, a verification code has been sent."
    }


@router.post("/reset-password")
def reset_password_endpoint(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    reset_password(
        db,
        str(request.email),
        request.verification_code,
        request.new_password,
    )
    return {"message": "Password updated successfully. You can now log in."}


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)) -> dict[str, str]:
    return {"message": "Logged out successfully"}
