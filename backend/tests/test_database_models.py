from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import Booking, Event, User


@pytest.fixture(scope="module", autouse=True)
def database_tables(db_engine):
    Base.metadata.create_all(db_engine)
    yield


@pytest.fixture
def db_session(db_engine):
    connection = db_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    try:
        yield session
    finally:
        session.close()
        if transaction.is_active:
            transaction.rollback()
        connection.close()


def _user(email: str = "person@example.com") -> User:
    return User(
        name="Test User",
        email=email,
        password_hash="hashed-password",
        role="USER",
    )


def _event(code: str = "EVT-001") -> Event:
    now = datetime.now(timezone.utc) + timedelta(days=30)
    return Event(
        event_code=code,
        name="Database Conference",
        venue="Main Hall",
        category="Conference",
        date_time=now,
        ticket_price=Decimal("499.00"),
        total_seats=100,
        available_seats=100,
    )


def test_database_tables_exist(db_engine):
    table_names = set(Base.metadata.tables)
    assert table_names == {
        "users",
        "events",
        "bookings",
        "password_reset_codes",
    }

    from sqlalchemy import inspect

    actual_tables = set(inspect(db_engine).get_table_names())
    assert {
        "users",
        "events",
        "bookings",
        "password_reset_codes",
    }.issubset(actual_tables)


def test_user_email_is_unique(db_session):
    db_session.add_all([_user("duplicate@example.com"), _user("duplicate@example.com")])

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_event_code_is_unique(db_session):
    db_session.add_all([_event("EVT-DUP"), _event("EVT-DUP")])

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_booking_relationships_are_loaded(db_session):
    user = _user("relationship@example.com")
    event = _event("EVT-REL")
    db_session.add_all([user, event])
    db_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        ticket_price_at_booking=event.ticket_price,
        total_price=Decimal("998.00"),
        status="CONFIRMED",
    )
    db_session.add(booking)
    db_session.flush()

    assert booking.user is user
    assert booking.event is event
    assert user.bookings == [booking]
    assert event.bookings == [booking]


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("tickets", 0),
        ("ticket_price_at_booking", Decimal("-1.00")),
        ("total_price", Decimal("-1.00")),
        ("status", "UNKNOWN"),
    ],
)
def test_booking_check_constraints(db_session, field, value):
    user = _user(f"{field}@example.com")
    event = _event(f"EVT-{field.upper()}")
    db_session.add_all([user, event])
    db_session.flush()

    values = {
        "user_id": user.id,
        "event_id": event.id,
        "tickets": 1,
        "ticket_price_at_booking": Decimal("499.00"),
        "total_price": Decimal("499.00"),
        "status": "CONFIRMED",
    }
    values[field] = value

    db_session.add(Booking(**values))
    with pytest.raises(IntegrityError):
        db_session.flush()


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("ticket_price", Decimal("-0.01")),
        ("total_seats", -1),
        ("available_seats", -1),
    ],
)
def test_event_check_constraints(db_session, field, value):
    event = _event(f"EVT-INVALID-{field}")
    setattr(event, field, value)
    db_session.add(event)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_event_available_seats_cannot_exceed_total_seats(db_session):
    event = _event("EVT-SEATS")
    event.available_seats = event.total_seats + 1
    db_session.add(event)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_user_role_is_constrained(db_session):
    user = _user("invalid-role@example.com")
    user.role = "SUPERUSER"
    db_session.add(user)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_cancelled_booking_remains_in_database(db_session):
    user = _user("cancelled@example.com")
    event = _event("EVT-CANCEL")
    db_session.add_all([user, event])
    db_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        ticket_price_at_booking=event.ticket_price,
        total_price=event.ticket_price,
        status="CONFIRMED",
    )
    db_session.add(booking)
    db_session.flush()
    booking.status = "CANCELLED"
    db_session.flush()

    stored = db_session.scalar(select(Booking).where(Booking.id == booking.id))
    assert stored is not None
    assert stored.status == "CANCELLED"
