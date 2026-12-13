import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.config.settings import settings
from app.errors import AppError

logger = logging.getLogger(__name__)


class EmailDeliveryError(AppError):
    status_code = 503
    detail = "Password reset email is unavailable. Please try again later."


class EmailConfigurationError(EmailDeliveryError):
    detail = (
        "Password reset email is not configured. Set SMTP_HOST and "
        "SMTP_FROM_EMAIL in backend/.env, then restart the backend."
    )


def ensure_password_reset_email_configured() -> None:
    smtp_host = (settings.smtp_host or "").strip()
    smtp_from_email = (settings.smtp_from_email or "").strip()
    smtp_username = (settings.smtp_username or "").strip()
    smtp_password = (
        settings.smtp_password.get_secret_value().strip()
        if settings.smtp_password is not None
        else ""
    )
    if not smtp_host or not smtp_from_email:
        logger.error("Password reset SMTP host or sender address is not configured")
        raise EmailConfigurationError
    if smtp_username and not smtp_password:
        logger.error("SMTP_PASSWORD is missing or empty")
        raise EmailConfigurationError(
            "SMTP_PASSWORD is missing or empty. Add the Gmail App Password to "
            "backend/.env, then restart the backend."
        )
    if smtp_password and not smtp_username:
        logger.error("SMTP_USERNAME is missing or empty")
        raise EmailConfigurationError(
            "SMTP_USERNAME is missing or empty. Add the Gmail address to backend/.env."
        )
    if smtp_host.lower() == "smtp.gmail.com" and not smtp_username:
        logger.error("Gmail SMTP requires an authenticated account")
        raise EmailConfigurationError(
            "Set SMTP_USERNAME and SMTP_PASSWORD to a Gmail address and App Password."
        )
    if not settings.smtp_use_tls:
        logger.error("Password reset email requires SMTP TLS")
        raise EmailConfigurationError("Set SMTP_USE_TLS=true for password reset email.")


def send_password_reset_code(
    email: str,
    code: str,
    expires_in_minutes: int,
) -> None:
    ensure_password_reset_email_configured()

    message = EmailMessage()
    message["Subject"] = "Your TicketNest password reset code"
    message["From"] = settings.smtp_from_email
    message["To"] = email
    message.set_content(
        "Use this verification code to reset your TicketNest password:\n\n"
        f"{code}\n\n"
        f"The code expires in {expires_in_minutes} minutes. "
        "If you did not request a reset, you can ignore this email."
    )

    try:
        with smtplib.SMTP(
            settings.smtp_host,
            settings.smtp_port,
            timeout=10,
        ) as server:
            server.starttls(context=ssl.create_default_context())
            if settings.smtp_username and settings.smtp_password:
                server.login(
                    settings.smtp_username,
                    settings.smtp_password.get_secret_value(),
                )
            server.send_message(message)
    except (OSError, smtplib.SMTPException):
        logger.exception("Could not deliver a password reset email")
        raise EmailDeliveryError from None
