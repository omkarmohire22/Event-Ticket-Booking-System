from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Booking, Event
from app.schemas.event import EventCreate


class DuplicateEventCodeError(Exception):
    pass


class EventNotFoundError(Exception):
    pass


class EventHasBookingsError(Exception):
    pass


class InvalidSeatCapacityError(Exception):
    pass


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def create_event(db: Session, request: EventCreate) -> Event:
    existing = db.scalar(select(Event).where(Event.event_code == request.event_code))
    if existing is not None:
        raise DuplicateEventCodeError

    event = Event(
        event_code=request.event_code,
        name=request.name,
        venue=request.venue,
        category=request.category,
        date_time=request.date_time,
        ticket_price=request.ticket_price,
        total_seats=request.total_seats,
        available_seats=request.total_seats,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def get_event_list(db: Session, page: int, page_size: int) -> tuple[int, list[Event]]:
    now = utc_now()
    filters = (Event.date_time > now,)
    total = db.scalar(select(func.count()).select_from(Event).where(*filters))
    events = list(
        db.scalars(
            select(Event)
            .where(*filters)
            .order_by(Event.date_time.asc(), Event.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    return int(total or 0), events


def search_events(
    db: Session,
    *,
    name: str | None,
    venue: str | None,
    category: str | None,
    start_date: datetime | None,
    end_date: datetime | None,
    min_price: Decimal | None,
    max_price: Decimal | None,
    page: int,
    page_size: int,
) -> tuple[int, list[Event]]:
    statement = select(Event).where(Event.date_time > utc_now())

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
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    return int(total or 0), events


def update_event(db: Session, event_id: int, values: dict) -> Event:
    event = db.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise EventNotFoundError

    if "event_code" in values:
        duplicate = db.scalar(
            select(Event).where(
                Event.event_code == values["event_code"],
                Event.id != event_id,
            )
        )
        if duplicate is not None:
            raise DuplicateEventCodeError

    if "total_seats" in values:
        booked_seats = event.total_seats - event.available_seats
        new_total = values["total_seats"]
        if new_total < booked_seats:
            raise InvalidSeatCapacityError
        values["available_seats"] = new_total - booked_seats

    for field, value in values.items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = db.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise EventNotFoundError

    has_bookings = db.scalar(
        select(func.count()).select_from(Booking).where(Booking.event_id == event_id)
    )
    if has_bookings:
        raise EventHasBookingsError

    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = db.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise EventNotFoundError

    event.total_seats += seats
    event.available_seats += seats
    db.commit()
    db.refresh(event)
    return event
