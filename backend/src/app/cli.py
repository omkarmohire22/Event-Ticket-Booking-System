import argparse

from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from app.config.database import SessionLocal
from app.config.settings import settings
from app.schemas.auth import RegisterRequest
from app.services.auth_service import AdminBootstrapConflictError, bootstrap_admin_user


def bootstrap_admin() -> None:
    if not settings.admin_bootstrap_email or settings.admin_bootstrap_password is None:
        raise SystemExit(
            "Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD before bootstrapping."
        )

    try:
        request = RegisterRequest(
            name="Administrator",
            email=settings.admin_bootstrap_email,
            password=settings.admin_bootstrap_password.get_secret_value(),
        )
    except ValidationError:
        raise SystemExit(
            "Bootstrap admin configuration is invalid. Check the email and password policy."
        ) from None

    try:
        with SessionLocal() as db:
            _admin, created = bootstrap_admin_user(db, request)
    except AdminBootstrapConflictError as error:
        raise SystemExit(error.detail) from None
    except IntegrityError:
        raise SystemExit(
            "The bootstrap account could not be created because the email is already in use."
        ) from None

    if created:
        print("Bootstrap administrator created.")
    else:
        print("Bootstrap administrator already exists; no account changes were made.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage Event Ticket Booking accounts.")
    parser.add_argument("command", choices=("bootstrap-admin",))
    args = parser.parse_args()

    if args.command == "bootstrap-admin":
        bootstrap_admin()


if __name__ == "__main__":
    main()
