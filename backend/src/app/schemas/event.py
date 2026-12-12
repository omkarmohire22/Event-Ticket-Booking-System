from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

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
    description: Optional[str] = None
    banner_image_url: Optional[str] = Field(default=None, max_length=2048)
    organizer_name: Optional[str] = Field(default=None, max_length=255)
    organizer_contact: Optional[str] = Field(default=None, max_length=320)
    policies: Optional[str] = None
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

    @field_validator("banner_image_url")
    @classmethod
    def validate_banner_image_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None or value == "":
            return None
        if value.startswith("/") and not value.startswith("//"):
            return value
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Banner image must use HTTP or HTTPS")
        return value

    @field_validator("organizer_name", "organizer_contact")
    @classmethod
    def validate_optional_text(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None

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
    description: Optional[str] = None
    banner_image_url: Optional[str] = Field(default=None, max_length=2048)
    organizer_name: Optional[str] = Field(default=None, max_length=255)
    organizer_contact: Optional[str] = Field(default=None, max_length=320)
    policies: Optional[str] = None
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

    @field_validator("banner_image_url")
    @classmethod
    def validate_optional_banner_image_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None or value == "":
            return None
        if value.startswith("/") and not value.startswith("//"):
            return value
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Banner image must use HTTP or HTTPS")
        return value

    @field_validator("organizer_name", "organizer_contact")
    @classmethod
    def validate_optional_organizer_text(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None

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
    description: str | None = None
    banner_image_url: str | None = None
    organizer_name: str | None = None
    organizer_contact: str | None = None
    policies: str | None = None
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
