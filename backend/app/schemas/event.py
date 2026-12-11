from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


ALLOWED_CATEGORY_LENGTH = 100


def _required_text(value: str, field_name: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError(f"{field_name} must not be blank")
    return value


class EventBase(BaseModel):
    event_code: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=255)
    venue: str = Field(min_length=1, max_length=255)
    category: str = Field(min_length=1, max_length=ALLOWED_CATEGORY_LENGTH)
    date_time: datetime
    ticket_price: Decimal = Field(ge=0, decimal_places=2)
    total_seats: int = Field(ge=0)

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        return _required_text(value, "Event code")

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _required_text(value, "Event name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _required_text(value, "Venue")

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _required_text(value, "Category")

    @field_validator("date_time")
    @classmethod
    def validate_future_date(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date and time must be in the future")
        return value


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    event_code: Optional[str] = Field(default=None, min_length=1, max_length=32)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    venue: Optional[str] = Field(default=None, min_length=1, max_length=255)
    category: Optional[str] = Field(default=None, min_length=1, max_length=ALLOWED_CATEGORY_LENGTH)
    date_time: Optional[datetime] = None
    ticket_price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    total_seats: Optional[int] = Field(default=None, ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Text fields must not be blank")
        return value

    @field_validator("date_time")
    @classmethod
    def validate_optional_future_date(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is None:
            return value
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value <= datetime.now(timezone.utc):
            raise ValueError("Event date and time must be in the future")
        return value


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal
    total_seats: int
    available_seats: int


class EventListResponse(BaseModel):
    total: int
    events: list[EventResponse]


class AddSeatsRequest(BaseModel):
    seats: int = Field(gt=0)


class AddSeatsResponse(BaseModel):
    message: str
    event: EventResponse
