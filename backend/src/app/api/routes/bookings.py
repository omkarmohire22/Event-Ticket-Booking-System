from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi import Query
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.middlewares.auth import get_current_user, require_admin
from app.db.models import User
from app.schemas.booking import (
    AdminBookingListResponse,
    AdminBookingResponse,
    AdminBookingSummary,
    BookingCancelResponse,
    BookingCreate,
    BookingResponse,
)
from app.services.booking_service import (
    BookingAlreadyCancelledError,
    BookingNotFoundError,
    BookingOwnershipError,
    EventNotFoundError,
    EventStartedError,
    InsufficientSeatsError,
    cancel_booking,
    create_booking,
    get_admin_booking_summary,
    get_admin_bookings,
    get_user_bookings,
)


router = APIRouter(prefix="/bookings", tags=["bookings"])
event_router = APIRouter(prefix="/events", tags=["bookings"])


@event_router.post("/{event_id}/book", status_code=status.HTTP_201_CREATED, response_model=BookingResponse)
def book_event(
    event_id: int,
    request: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    try:
        booking = create_booking(db, current_user, event_id, request.tickets)
    except EventNotFoundError:
        raise HTTPException(status_code=404, detail="Event not found") from None
    except EventStartedError:
        raise HTTPException(status_code=409, detail="Event has already started") from None
    except InsufficientSeatsError:
        raise HTTPException(status_code=409, detail="Not enough tickets available") from None

    return BookingResponse(
        id=booking.id,
        user_id=booking.user_id,
        event_id=booking.event_id,
        event_name=booking.event.name,
        tickets=booking.tickets,
        ticket_price_at_booking=booking.ticket_price_at_booking,
        total_price=booking.total_price,
        status=booking.status,
        booked_at=booking.booked_at,
        updated_at=booking.updated_at,
        event_date_time=booking.event.date_time,
        venue=booking.event.venue,
    )


@router.get("/me", response_model=list[BookingResponse])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingResponse]:
    return [
        BookingResponse(
            id=booking.id,
            user_id=booking.user_id,
            event_id=booking.event_id,
            event_name=booking.event.name,
            tickets=booking.tickets,
            ticket_price_at_booking=booking.ticket_price_at_booking,
            total_price=booking.total_price,
            status=booking.status,
            booked_at=booking.booked_at,
            updated_at=booking.updated_at,
            event_date_time=booking.event.date_time,
            venue=booking.event.venue,
        )
        for booking in get_user_bookings(db, current_user)
    ]


@router.get("/admin", response_model=AdminBookingListResponse)
def admin_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status_filter: Literal["CONFIRMED", "CANCELLED"] | None = Query(default=None, alias="status"),
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> AdminBookingListResponse:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="Start date cannot be later than end date")

    total, rows = get_admin_bookings(
        db,
        page=page,
        page_size=page_size,
        status=status_filter,
        start_date=start_date,
        end_date=end_date,
        search=search,
    )
    summary_total, confirmed, cancelled, confirmed_value = get_admin_booking_summary(db)
    return AdminBookingListResponse(
        total=total,
        page=page,
        page_size=page_size,
        bookings=[
            AdminBookingResponse(
                id=booking.id,
                user_id=user.id,
                customer_name=user.name,
                customer_email=user.email,
                event_id=event.id,
                event_code=event.event_code,
                event_name=event.name,
                event_date_time=event.date_time,
                venue=event.venue,
                tickets=booking.tickets,
                ticket_price_at_booking=booking.ticket_price_at_booking,
                total_price=booking.total_price,
                status=booking.status,
                booked_at=booking.booked_at,
            )
            for booking, user, event in rows
        ],
        summary=AdminBookingSummary(
            total_bookings=summary_total,
            confirmed_bookings=confirmed,
            cancelled_bookings=cancelled,
            confirmed_booking_value=confirmed_value,
        ),
    )


@router.post("/{booking_id}/cancel", response_model=BookingCancelResponse)
def cancel(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingCancelResponse:
    try:
        _booking, tickets_restored = cancel_booking(db, current_user, booking_id)
    except BookingNotFoundError:
        raise HTTPException(status_code=404, detail="Booking not found") from None
    except BookingOwnershipError:
        raise HTTPException(status_code=403, detail="You cannot cancel another user's booking") from None
    except BookingAlreadyCancelledError:
        raise HTTPException(status_code=409, detail="Booking is already cancelled") from None
    except EventStartedError:
        raise HTTPException(status_code=409, detail="Cancellation is not allowed after the event starts") from None
    except EventNotFoundError:
        raise HTTPException(status_code=404, detail="Event not found") from None

    return BookingCancelResponse(
        message="Booking cancelled successfully",
        booking_id=booking_id,
        status="CANCELLED",
        tickets_restored=tickets_restored,
    )
