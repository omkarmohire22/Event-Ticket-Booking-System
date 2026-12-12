from datetime import date, datetime, time, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.db.models import User
from app.middlewares.auth import require_admin
from app.schemas.event import (
    AddSeatsRequest,
    AddSeatsResponse,
    EventCreate,
    EventListResponse,
    EventResponse,
    EventUpdate,
)
from app.services.event_service import (
    add_seats,
    create_event,
    delete_event,
    get_event,
    get_event_list,
    search_events,
    update_event,
)

router = APIRouter(prefix="/events", tags=["events"])
MAX_EVENT_SEARCH_TEXT_LENGTH = 200


@router.post("", status_code=status.HTTP_201_CREATED, response_model=EventResponse)
def create(
    request: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventResponse:
    try:
        event = create_event(db, request)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Event could not be created") from None
    return EventResponse.model_validate(event)


@router.get("", response_model=EventListResponse)
def upcoming(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
) -> EventListResponse:
    total, events = get_event_list(db, page, page_size)
    return EventListResponse(
        total=total, events=[EventResponse.model_validate(event) for event in events]
    )


@router.get("/search", response_model=EventListResponse)
def search(
    name: str | None = Query(default=None, max_length=MAX_EVENT_SEARCH_TEXT_LENGTH),
    venue: str | None = Query(default=None, max_length=MAX_EVENT_SEARCH_TEXT_LENGTH),
    category: str | None = Query(default=None, max_length=MAX_EVENT_SEARCH_TEXT_LENGTH),
    start_date: date | None = None,
    end_date: date | None = None,
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
) -> EventListResponse:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="Start date cannot be later than end date")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=422, detail="Minimum price cannot exceed maximum price")

    start_datetime = (
        datetime.combine(start_date, time.min, tzinfo=timezone.utc) if start_date else None
    )
    end_datetime = datetime.combine(end_date, time.max, tzinfo=timezone.utc) if end_date else None
    total, events = search_events(
        db,
        name=name,
        venue=venue,
        category=category,
        start_date=start_datetime,
        end_date=end_datetime,
        min_price=min_price,
        max_price=max_price,
        page=page,
        page_size=page_size,
    )
    return EventListResponse(
        total=total, events=[EventResponse.model_validate(event) for event in events]
    )


@router.get("/{event_id}", response_model=EventResponse)
def event_detail(
    event_id: int,
    db: Session = Depends(get_db),
) -> EventResponse:
    return EventResponse.model_validate(get_event(db, event_id))


@router.put("/{event_id}", response_model=EventResponse)
def update(
    event_id: int,
    request: EventUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventResponse:
    values = request.model_dump(exclude_unset=True)
    try:
        event = update_event(db, event_id, values)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=422, detail="Invalid event information") from None
    return EventResponse.model_validate(event)


@router.delete("/{event_id}", status_code=status.HTTP_200_OK)
def remove(
    event_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> dict[str, str]:
    delete_event(db, event_id)
    return {"message": "Event deleted successfully"}


@router.post("/{event_id}/add-seats", response_model=AddSeatsResponse)
def seats(
    event_id: int,
    request: AddSeatsRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> AddSeatsResponse:
    event = add_seats(db, event_id, request.seats)
    return AddSeatsResponse(
        message="Seats added successfully",
        event=EventResponse.model_validate(event),
    )
