from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.db.models import Booking, Event, User
from app.errors import AppError
from app.repositories.booking_repository import (
    get_admin_booking_summary as load_admin_booking_summary,
)
from app.repositories.booking_repository import (
    get_booking_for_update,
    list_admin_bookings,
    list_bookings_for_user,
    save_booking,
)
from app.repositories.event_repository import get_event_for_update


class BookingNotFoundError(AppError):
    status_code = 404
    detail = "Booking not found"


class EventNotFoundError(AppError):
    status_code = 404
    detail = "Event not found"


class EventStartedError(AppError):
    status_code = 409
    detail = "Event has already started"


class InsufficientSeatsError(AppError):
    status_code = 409
    detail = "Not enough tickets available"


class BookingOwnershipError(AppError):
    status_code = 403
    detail = "You cannot cancel another user's booking"


class BookingAlreadyCancelledError(AppError):
    status_code = 409
    detail = "Booking is already cancelled"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _as_aware(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def create_booking(db: Session, current_user: User, event_id: int, tickets: int) -> Booking:
    event = get_event_for_update(db, event_id)
    if event is None:
        raise EventNotFoundError

    if _as_aware(event.date_time) <= utc_now():
        raise EventStartedError("Event has already started")

    if tickets > event.available_seats:
        raise InsufficientSeatsError

    total_price = event.ticket_price * tickets
    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=tickets,
        ticket_price_at_booking=event.ticket_price,
        total_price=Decimal(total_price).quantize(Decimal("0.01")),
        status="CONFIRMED",
    )
    event.available_seats -= tickets
    return save_booking(db, booking)


def get_user_bookings(db: Session, current_user: User) -> list[Booking]:
    return list_bookings_for_user(db, current_user.id)


def get_admin_bookings(
    db: Session,
    *,
    page: int,
    page_size: int,
    status: str | None,
    start_date: date | None,
    end_date: date | None,
    search: str | None,
) -> tuple[int, list[tuple[Booking, User, Event]]]:
    return list_admin_bookings(
        db,
        page=page,
        page_size=page_size,
        status=status,
        start_date=start_date,
        end_date=end_date,
        search=search,
    )


def get_admin_booking_summary(db: Session) -> tuple[int, int, int, Decimal]:
    return load_admin_booking_summary(db)


def cancel_booking(db: Session, current_user: User, booking_id: int) -> tuple[Booking, int]:
    booking = get_booking_for_update(db, booking_id)
    if booking is None:
        raise BookingNotFoundError

    if booking.user_id != current_user.id:
        raise BookingOwnershipError

    if booking.status == "CANCELLED":
        raise BookingAlreadyCancelledError

    event = get_event_for_update(db, booking.event_id)
    if event is None:
        raise EventNotFoundError

    if _as_aware(event.date_time) <= utc_now():
        raise EventStartedError("Cancellation is not allowed after the event starts")

    tickets_restored = booking.tickets
    event.available_seats = min(event.total_seats, event.available_seats + tickets_restored)
    booking.status = "CANCELLED"

    return save_booking(db, booking), tickets_restored
