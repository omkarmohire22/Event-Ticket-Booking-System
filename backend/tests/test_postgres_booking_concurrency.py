import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, inspect, select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import Booking, Event, User
from app.config.database import get_db
from app.main import app
from app.utils.security import create_access_token


@pytest.fixture
def postgres_booking_client():
    test_database_url = os.environ.get("TEST_DATABASE_URL")
    if not test_database_url:
        pytest.skip("Set TEST_DATABASE_URL to an empty disposable PostgreSQL database.")

    engine = create_engine(test_database_url, pool_size=5, max_overflow=0)
    if engine.dialect.name != "postgresql":
        engine.dispose()
        pytest.skip("Booking concurrency tests require PostgreSQL row-level locks.")

    with engine.connect() as connection:
        existing_tables = inspect(connection).get_table_names(schema="public")
    if existing_tables:
        engine.dispose()
        pytest.fail(
            "PostgreSQL concurrency tests require an empty disposable database; "
            f"found tables: {', '.join(existing_tables)}"
        )

    Base.metadata.create_all(engine)
    previous_override = app.dependency_overrides.get(get_db)

    def override_get_db():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    try:
        with Session(engine) as db:
            users = [
                User(
                    name=f"Concurrency User {index}",
                    email=f"concurrency-{index}@example.com",
                    password_hash="unused",
                    role="USER",
                )
                for index in range(2)
            ]
            events = [
                Event(
                    event_code=f"RACE{index}",
                    name=f"Concurrency Event {index}",
                    venue="Test venue",
                    category="test",
                    date_time=datetime.now(timezone.utc) + timedelta(days=30),
                    ticket_price=Decimal("10.00"),
                    total_seats=1 if index == 0 else 2,
                    available_seats=1 if index == 0 else 2,
                )
                for index in range(2)
            ]
            db.add_all([*users, *events])
            db.commit()
            for record in [*users, *events]:
                db.refresh(record)
            user_tokens = [create_access_token(user.id, user.role) for user in users]
            event_ids = [event.id for event in events]

        with TestClient(app) as client:
            yield client, engine, user_tokens, event_ids
    finally:
        if previous_override is None:
            app.dependency_overrides.pop(get_db, None)
        else:
            app.dependency_overrides[get_db] = previous_override
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.mark.postgres
def test_concurrent_bookings_cannot_exceed_event_capacity(postgres_booking_client):
    client, engine, user_tokens, event_ids = postgres_booking_client
    event_id = event_ids[0]
    barrier = Barrier(2)

    def book(token):
        barrier.wait(timeout=10)
        return client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 1},
            headers={"Authorization": f"Bearer {token}"},
        )

    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(executor.map(book, user_tokens))

    assert sorted(response.status_code for response in responses) == [201, 409]
    with Session(engine) as db:
        event = db.get(Event, event_id)
        booking_count = db.scalar(
            select(func.count(Booking.id)).where(Booking.event_id == event_id)
        )
        assert event.available_seats == 0
        assert booking_count == 1


@pytest.mark.postgres
def test_concurrent_requests_with_same_idempotency_key_create_one_booking(
    postgres_booking_client,
):
    client, engine, user_tokens, event_ids = postgres_booking_client
    event_id = event_ids[1]
    headers = {
        "Authorization": f"Bearer {user_tokens[0]}",
        "Idempotency-Key": "concurrent-retry-key",
    }
    barrier = Barrier(2)

    def book():
        barrier.wait(timeout=10)
        return client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 1},
            headers=headers,
        )

    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(executor.map(lambda _index: book(), range(2)))

    assert sorted(response.status_code for response in responses) == [200, 201]
    assert responses[0].json()["id"] == responses[1].json()["id"]
    with Session(engine) as db:
        event = db.get(Event, event_id)
        booking_count = db.scalar(
            select(func.count(Booking.id)).where(Booking.event_id == event_id)
        )
        assert event.available_seats == 1
        assert booking_count == 1


@pytest.mark.postgres
def test_concurrent_cancellations_restore_seats_only_once(postgres_booking_client):
    client, engine, user_tokens, event_ids = postgres_booking_client
    event_id = event_ids[1]
    headers = {"Authorization": f"Bearer {user_tokens[0]}"}
    created = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]

    barrier = Barrier(2)

    def cancel():
        barrier.wait(timeout=10)
        return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)

    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(executor.map(lambda _index: cancel(), range(2)))

    assert sorted(response.status_code for response in responses) == [200, 409]
    with Session(engine) as db:
        event = db.get(Event, event_id)
        booking = db.get(Booking, booking_id)
        assert event.available_seats == 2
        assert booking.status == "CANCELLED"


@pytest.mark.postgres
def test_concurrent_booking_and_cancellation_preserve_seat_invariant(
    postgres_booking_client,
):
    client, engine, user_tokens, event_ids = postgres_booking_client
    event_id = event_ids[1]
    owner_headers = {"Authorization": f"Bearer {user_tokens[0]}"}
    buyer_headers = {"Authorization": f"Bearer {user_tokens[1]}"}
    initial = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 1},
        headers=owner_headers,
    )
    assert initial.status_code == 201
    booking_id = initial.json()["id"]
    barrier = Barrier(2)

    def cancel():
        barrier.wait(timeout=10)
        return client.post(
            f"/api/bookings/{booking_id}/cancel",
            headers=owner_headers,
        )

    def book():
        barrier.wait(timeout=10)
        return client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 1},
            headers=buyer_headers,
        )

    with ThreadPoolExecutor(max_workers=2) as executor:
        cancellation_future = executor.submit(cancel)
        booking_future = executor.submit(book)
        cancellation = cancellation_future.result()
        booking = booking_future.result()

    assert cancellation.status_code == 200
    assert booking.status_code == 201
    with Session(engine) as db:
        event = db.get(Event, event_id)
        confirmed_tickets = db.scalar(
            select(func.sum(Booking.tickets)).where(
                Booking.event_id == event_id,
                Booking.status == "CONFIRMED",
            )
        )
        assert event.available_seats == 1
        assert event.available_seats == event.total_seats - confirmed_tickets
