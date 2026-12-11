from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db.models import Booking, Event


def find_event_by_code(
    db: Session,
    event_code: str,
    *,
    exclude_event_id: int | None = None,
) -> Event | None:
    statement = select(Event).where(Event.event_code == event_code)
    if exclude_event_id is not None:
        statement = statement.where(Event.id != exclude_event_id)
    return db.scalar(statement)


def get_event_for_update(db: Session, event_id: int) -> Event | None:
    return db.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )


def list_upcoming_events(
    db: Session,
    *,
    now: datetime,
    offset: int,
    limit: int,
) -> tuple[int, list[Event]]:
    filters = (Event.date_time > now,)
    total = db.scalar(select(func.count()).select_from(Event).where(*filters))
    events = list(
        db.scalars(
            select(Event)
            .where(*filters)
            .order_by(Event.date_time.asc(), Event.id.asc())
            .offset(offset)
            .limit(limit)
        )
    )
    return int(total or 0), events


def search_upcoming_events(
    db: Session,
    *,
    now: datetime,
    name: str | None,
    venue: str | None,
    category: str | None,
    start_date: datetime | None,
    end_date: datetime | None,
    min_price: Decimal | None,
    max_price: Decimal | None,
    offset: int,
    limit: int,
) -> tuple[int, list[Event]]:
    statement = select(Event).where(Event.date_time > now)

    if name:
        statement = statement.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        statement = statement.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category:
        statement = statement.where(Event.category.ilike(category.strip()))
    if start_date:
        statement = statement.where(Event.date_time >= start_date)
    if end_date:
        statement = statement.where(Event.date_time <= end_date)
    if min_price is not None:
        statement = statement.where(Event.ticket_price >= min_price)
    if max_price is not None:
        statement = statement.where(Event.ticket_price <= max_price)

    total = db.scalar(select(func.count()).select_from(statement.subquery()))
    events = list(
        db.scalars(
            statement.order_by(Event.date_time.asc(), Event.id.asc())
            .offset(offset)
            .limit(limit)
        )
    )
    return int(total or 0), events


def save_event(db: Session, event: Event) -> Event:
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def commit_event(db: Session, event: Event) -> Event:
    db.commit()
    db.refresh(event)
    return event


def event_has_bookings(db: Session, event_id: int) -> bool:
    return bool(
        db.scalar(
            select(func.count())
            .select_from(Booking)
            .where(Booking.event_id == event_id)
        )
    )


def delete_event(db: Session, event: Event) -> None:
    db.delete(event)
    db.commit()
