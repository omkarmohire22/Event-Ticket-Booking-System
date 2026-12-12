from pydantic import SecretStr
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app import cli
from app.db.base import Base
from app.db.models import User


def test_admin_bootstrap_cli_is_idempotent_and_does_not_print_password(
    monkeypatch,
    capsys,
):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    monkeypatch.setattr(cli, "SessionLocal", lambda: Session(engine))
    monkeypatch.setattr(cli.settings, "admin_bootstrap_email", "bootstrap@example.com")
    monkeypatch.setattr(
        cli.settings,
        "admin_bootstrap_password",
        SecretStr("StrongPassword@123"),
    )

    try:
        cli.bootstrap_admin()
        cli.bootstrap_admin()
        output = capsys.readouterr().out

        with Session(engine) as db:
            admin = db.scalar(select(User).where(User.email == "bootstrap@example.com"))

        assert admin is not None
        assert admin.role == "ADMIN"
        assert output.count("Bootstrap administrator created.") == 1
        assert "already exists; no account changes were made" in output
        assert "StrongPassword@123" not in output
    finally:
        engine.dispose()
