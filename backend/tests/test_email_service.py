import smtplib
import ssl
from email.message import EmailMessage

import pytest
from pydantic import SecretStr

from app.config.settings import settings
from app.services.email_service import (
    EmailConfigurationError,
    EmailDeliveryError,
    send_password_reset_code,
)


def test_password_reset_email_uses_tls_and_contains_code(monkeypatch):
    sent_messages: list[EmailMessage] = []
    connection_details: dict[str, object] = {}

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            connection_details.update(host=host, port=port, timeout=timeout)

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def starttls(self, context):
            connection_details["tls_context"] = context

        def login(self, username, password):
            connection_details["credentials"] = (username, password)

        def send_message(self, message):
            sent_messages.append(message)

    monkeypatch.setattr(settings, "smtp_host", "mail.example.test")
    monkeypatch.setattr(settings, "smtp_port", 587)
    monkeypatch.setattr(settings, "smtp_username", "mailer")
    monkeypatch.setattr(settings, "smtp_password", SecretStr("mail-password"))
    monkeypatch.setattr(settings, "smtp_from_email", "tickets@example.test")
    monkeypatch.setattr(settings, "smtp_use_tls", True)
    monkeypatch.setattr("app.services.email_service.smtplib.SMTP", FakeSMTP)

    send_password_reset_code("user@example.test", "036194", 10)

    assert connection_details["host"] == "mail.example.test"
    assert connection_details["port"] == 587
    assert connection_details["credentials"] == ("mailer", "mail-password")
    assert isinstance(connection_details["tls_context"], ssl.SSLContext)
    assert sent_messages[0]["To"] == "user@example.test"
    assert "036194" in sent_messages[0].get_content()


def test_password_reset_email_requires_smtp_configuration(monkeypatch):
    monkeypatch.setattr(settings, "smtp_host", None)
    monkeypatch.setattr(settings, "smtp_from_email", None)

    with pytest.raises(EmailConfigurationError, match="SMTP_HOST"):
        send_password_reset_code("user@example.test", "036194", 10)


def test_smtp_password_must_be_nonempty_when_username_is_configured(monkeypatch):
    monkeypatch.setattr(settings, "smtp_host", "mail.example.test")
    monkeypatch.setattr(settings, "smtp_from_email", "tickets@example.test")
    monkeypatch.setattr(settings, "smtp_username", "mailer")
    monkeypatch.setattr(settings, "smtp_password", SecretStr(""))
    monkeypatch.setattr(settings, "smtp_use_tls", True)

    with pytest.raises(EmailConfigurationError, match="SMTP_PASSWORD"):
        send_password_reset_code("user@example.test", "036194", 10)


def test_smtp_failure_is_reported_without_hiding_error(monkeypatch):
    class BrokenSMTP:
        def __init__(self, *_args, **_kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def starttls(self, **_kwargs):
            raise smtplib.SMTPException("TLS failed")

    monkeypatch.setattr(settings, "smtp_host", "mail.example.test")
    monkeypatch.setattr(settings, "smtp_from_email", "tickets@example.test")
    monkeypatch.setattr(settings, "smtp_username", None)
    monkeypatch.setattr(settings, "smtp_password", None)
    monkeypatch.setattr(settings, "smtp_use_tls", True)
    monkeypatch.setattr("app.services.email_service.smtplib.SMTP", BrokenSMTP)

    with pytest.raises(EmailDeliveryError):
        send_password_reset_code("user@example.test", "036194", 10)
