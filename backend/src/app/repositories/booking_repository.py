from datetime import date, datetime, time, timezone
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Booking, Event, User


def get_booking_for_update(db: Session, booking_id: int) -> Booking | None:
    return db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())


def get_booking_by_idempotency_key(
    db: Session,
    user_id: int,
    idempotency_key: str,
) -> Booking | None:
    return db.scalar(
        select(Booking).where(
            Booking.user_id == user_id,
            Booking.idempotency_key == idempotency_key,
        )
    )


def list_bookings_for_user(db: Session, user_id: int) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .options(selectinload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
    )


def list_admin_bookings(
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

    joins = Booking.__table__.join(User.__table__, Booking.user_id == User.id).join(
        Event.__table__, Booking.event_id == Event.id
    )
    total = db.scalar(select(func.count(Booking.id)).select_from(joins).where(*conditions)) or 0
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


def get_admin_booking_summary(
    db: Session,
) -> tuple[int, int, int, Decimal]:
    total = db.scalar(select(func.count(Booking.id))) or 0
    confirmed = db.scalar(select(func.count(Booking.id)).where(Booking.status == "CONFIRMED")) or 0
    cancelled = db.scalar(select(func.count(Booking.id)).where(Booking.status == "CANCELLED")) or 0
    confirmed_value = db.scalar(
        select(func.sum(Booking.total_price)).where(Booking.status == "CONFIRMED")
    ) or Decimal("0.00")
    return int(total), int(confirmed), int(cancelled), Decimal(confirmed_value)


def save_booking(db: Session, booking: Booking) -> Booking:
    db.add(booking)
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(booking)
    return booking
