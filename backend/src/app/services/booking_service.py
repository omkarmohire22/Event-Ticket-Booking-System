from datetime import date, datetime, time, timezone
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db.models import Booking, Event, User


class BookingNotFoundError(Exception):
    pass


class EventNotFoundError(Exception):
    pass


class EventStartedError(Exception):
    pass


class InsufficientSeatsError(Exception):
    pass


class BookingOwnershipError(Exception):
    pass


class BookingAlreadyCancelledError(Exception):
    pass


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _as_aware(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def create_booking(db: Session, current_user: User, event_id: int, tickets: int) -> Booking:
    event = db.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise EventNotFoundError

    if _as_aware(event.date_time) <= utc_now():
        raise EventStartedError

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
    db.add(booking)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking


def get_user_bookings(db: Session, current_user: User) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .where(Booking.user_id == current_user.id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
    )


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
    conditions = []
    if status:
        conditions.append(Booking.status == status)
    if start_date:
        conditions.append(
            Booking.booked_at >= datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        )
    if end_date:
        conditions.append(
            Booking.booked_at <= datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        )
    if search:
        pattern = f"%{search.strip()}%"
        conditions.append(
            or_(
                User.name.ilike(pattern),
                User.email.ilike(pattern),
                Event.name.ilike(pattern),
                Event.event_code.ilike(pattern),
            )
        )

    joins = (
        Booking.__table__
        .join(User.__table__, Booking.user_id == User.id)
        .join(Event.__table__, Booking.event_id == Event.id)
    )
    total = db.scalar(
        select(func.count(Booking.id)).select_from(joins).where(*conditions)
    ) or 0
    rows = db.execute(
        select(Booking, User, Event)
        .join(User, Booking.user_id == User.id)
        .join(Event, Booking.event_id == Event.id)
        .where(*conditions)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return int(total), [(booking, user, event) for booking, user, event in rows]


def get_admin_booking_summary(db: Session) -> tuple[int, int, int, Decimal]:
    total = db.scalar(select(func.count(Booking.id))) or 0
    confirmed = db.scalar(
        select(func.count(Booking.id)).where(Booking.status == "CONFIRMED")
    ) or 0
    cancelled = db.scalar(
        select(func.count(Booking.id)).where(Booking.status == "CANCELLED")
    ) or 0
    confirmed_value = db.scalar(
        select(func.sum(Booking.total_price)).where(Booking.status == "CONFIRMED")
    ) or Decimal("0.00")
    return int(total), int(confirmed), int(cancelled), Decimal(confirmed_value)


def cancel_booking(db: Session, current_user: User, booking_id: int) -> tuple[Booking, int]:
    booking = db.scalar(
        select(Booking).where(Booking.id == booking_id).with_for_update()
    )
    if booking is None:
        raise BookingNotFoundError

    if booking.user_id != current_user.id:
        raise BookingOwnershipError

    if booking.status == "CANCELLED":
        raise BookingAlreadyCancelledError

    event = db.scalar(
        select(Event).where(Event.id == booking.event_id).with_for_update()
    )
    if event is None:
        raise EventNotFoundError

    if _as_aware(event.date_time) <= utc_now():
        raise EventStartedError

    tickets_restored = booking.tickets
    event.available_seats = min(event.total_seats, event.available_seats + tickets_restored)
    booking.status = "CANCELLED"

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking, tickets_restored
