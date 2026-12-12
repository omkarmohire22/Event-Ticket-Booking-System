from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.db.models import Event
from app.errors import AppError
from app.repositories.event_repository import (
    commit_event,
    event_has_bookings,
    find_event_by_code,
    get_event_by_id,
    get_event_for_update,
    list_upcoming_events,
    save_event,
    search_upcoming_events,
)
from app.repositories.event_repository import (
    delete_event as remove_event,
)
from app.repositories.event_repository import (
    get_admin_dashboard_metrics as load_admin_dashboard_metrics,
)
from app.repositories.event_repository import (
    list_admin_events as load_admin_events,
)
from app.schemas.event import EventCreate


class DuplicateEventCodeError(AppError):
    status_code = 409
    detail = "Event code already exists"


class EventNotFoundError(AppError):
    status_code = 404
    detail = "Event not found"


class EventHasBookingsError(AppError):
    status_code = 409
    detail = "This event cannot be deleted because booking records exist."


class InvalidSeatCapacityError(AppError):
    status_code = 422
    detail = "Total seats cannot be below the booked seat count"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def create_event(db: Session, request: EventCreate) -> Event:
    existing = find_event_by_code(db, request.event_code)
    if existing is not None:
        raise DuplicateEventCodeError

    event = Event(
        event_code=request.event_code,
        name=request.name,
        venue=request.venue,
        category=request.category,
        date_time=request.date_time,
        description=request.description,
        banner_image_url=request.banner_image_url,
        organizer_name=request.organizer_name,
        organizer_contact=request.organizer_contact,
        policies=request.policies,
        ticket_price=request.ticket_price,
        total_seats=request.total_seats,
        available_seats=request.total_seats,
    )
    return save_event(db, event)


def get_event_list(db: Session, page: int, page_size: int) -> tuple[int, list[Event]]:
    return list_upcoming_events(
        db,
        now=utc_now(),
        offset=(page - 1) * page_size,
        limit=page_size,
    )


def get_event(db: Session, event_id: int) -> Event:
    event = get_event_by_id(db, event_id)
    if event is None:
        raise EventNotFoundError
    return event


def get_admin_event_list(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: str | None,
) -> tuple[int, list[Event]]:
    return load_admin_events(
        db,
        search=search,
        offset=(page - 1) * page_size,
        limit=page_size,
    )


def get_admin_dashboard(db: Session) -> dict[str, int]:
    return load_admin_dashboard_metrics(db, utc_now())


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
    return search_upcoming_events(
        db,
        now=utc_now(),
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        offset=(page - 1) * page_size,
        limit=page_size,
    )


def update_event(db: Session, event_id: int, values: dict) -> Event:
    event = get_event_for_update(db, event_id)
    if event is None:
        raise EventNotFoundError

    if "event_code" in values:
        duplicate = find_event_by_code(
            db,
            values["event_code"],
            exclude_event_id=event_id,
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

    return commit_event(db, event)


def delete_event(db: Session, event_id: int) -> None:
    event = get_event_for_update(db, event_id)
    if event is None:
        raise EventNotFoundError

    if event_has_bookings(db, event_id):
        raise EventHasBookingsError

    remove_event(db, event)


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = get_event_for_update(db, event_id)
    if event is None:
        raise EventNotFoundError

    event.total_seats += seats
    event.available_seats += seats
    return commit_event(db, event)
