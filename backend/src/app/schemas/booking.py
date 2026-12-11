from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class BookingCreate(BaseModel):
    tickets: int = Field(gt=0, strict=True)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    event_name: str | None = None
    tickets: int
    ticket_price_at_booking: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime
    updated_at: datetime | None = None
    event_date_time: datetime | None = None
    venue: str | None = None


class BookingCancelResponse(BaseModel):
    message: str
    booking_id: int
    status: str
    tickets_restored: int


class AdminBookingResponse(BaseModel):
    id: int
    user_id: int
    customer_name: str
    customer_email: str
    event_id: int
    event_code: str
    event_name: str
    event_date_time: datetime
    venue: str
    tickets: int
    ticket_price_at_booking: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime


class AdminBookingSummary(BaseModel):
    total_bookings: int
    confirmed_bookings: int
    cancelled_bookings: int
    confirmed_booking_value: Decimal


class AdminBookingListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    bookings: list[AdminBookingResponse]
    summary: AdminBookingSummary
