from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.utils.security import create_access_token
from app.db.base import Base
from app.db.models import Booking, Event, User
from app.config.database import get_db
from app.main import app


@pytest.fixture
def booking_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    with Session(engine) as db:
        owner = User(name="Owner", email="owner@example.com", password_hash="unused", role="USER")
        other = User(name="Other", email="other@example.com", password_hash="unused", role="USER")
        admin = User(name="Admin", email="admin@example.com", password_hash="unused", role="ADMIN")
        future_event = Event(
            event_code="FUTURE2027",
            name="Future Conference",
            venue="Mumbai",
            category="tech",
            date_time=datetime.now(timezone.utc) + timedelta(days=30),
            ticket_price=Decimal("500.00"),
            total_seats=5,
            available_seats=5,
        )
        past_event = Event(
            event_code="PAST2020",
            name="Past Conference",
            venue="Pune",
            category="tech",
            date_time=datetime.now(timezone.utc) - timedelta(days=30),
            ticket_price=Decimal("300.00"),
            total_seats=10,
            available_seats=10,
        )
        db.add_all([owner, other, admin, future_event, past_event])
        db.commit()
        db.refresh(owner)
        db.refresh(other)
        db.refresh(admin)
        db.refresh(future_event)
        db.refresh(past_event)
        owner_token = create_access_token(owner.id, "USER")
        other_token = create_access_token(other.id, "USER")
        admin_token = create_access_token(admin.id, "ADMIN")
        ids = (owner.id, other.id, future_event.id, past_event.id)

    try:
        with TestClient(app) as client:
            yield client, engine, owner_token, other_token, ids, admin_token
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_booking_validates_auth_quantity_and_availability(booking_client):
    client, engine, owner_token, _, ids, _ = booking_client
    _, _, future_id, past_id = ids

    assert client.post(f"/api/events/{future_id}/book", json={"tickets": 2}).status_code == 401
    assert client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 0},
        headers=auth(owner_token),
    ).status_code == 422
    assert client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 1.5},
        headers=auth(owner_token),
    ).status_code == 422
    assert client.post(
        f"/api/events/{past_id}/book",
        json={"tickets": 1},
        headers=auth(owner_token),
    ).status_code == 409
    assert client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 6},
        headers=auth(owner_token),
    ).status_code == 409

    response = client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 2},
        headers=auth(owner_token),
    )
    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert body["total_price"] == "1000.00"
    assert body["status"] == "CONFIRMED"

    with Session(engine) as db:
        event = db.scalar(select(Event).where(Event.id == future_id))
        booking = db.scalar(select(Booking).where(Booking.event_id == future_id))
        assert event.available_seats == 3
        assert booking.total_price == Decimal("1000.00")


def test_my_bookings_is_user_scoped_and_cancel_restores_seats(booking_client):
    client, engine, owner_token, other_token, ids, _ = booking_client
    _, _, future_id, _ = ids

    created = client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 3},
        headers=auth(owner_token),
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]

    own = client.get("/api/bookings/me", headers=auth(owner_token))
    assert own.status_code == 200
    assert len(own.json()) == 1
    assert own.json()[0]["event_name"] == "Future Conference"

    other = client.get("/api/bookings/me", headers=auth(other_token))
    assert other.status_code == 200
    assert other.json() == []

    denied = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=auth(other_token),
    )
    assert denied.status_code == 403

    cancelled = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=auth(owner_token),
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["tickets_restored"] == 3

    duplicate = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=auth(owner_token),
    )
    assert duplicate.status_code == 409

    with Session(engine) as db:
        event = db.scalar(select(Event).where(Event.id == future_id))
        booking = db.scalar(select(Booking).where(Booking.id == booking_id))
        assert event.available_seats == 5
        assert booking.status == "CANCELLED"


def test_booking_nonexistent_event_and_cancel_nonexistent(booking_client):
    client, _, owner_token, _, _, _ = booking_client
    assert client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=auth(owner_token),
    ).status_code == 404
    assert client.post(
        "/api/bookings/999999/cancel",
        headers=auth(owner_token),
    ).status_code == 404


def test_admin_bookings_are_admin_only_paginated_and_summarized(booking_client):
    client, _, owner_token, _, ids, admin_token = booking_client
    _, _, future_id, _ = ids
    first = client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 2},
        headers=auth(owner_token),
    )
    second = client.post(
        f"/api/events/{future_id}/book",
        json={"tickets": 1},
        headers=auth(owner_token),
    )
    assert first.status_code == second.status_code == 201
    cancelled_id = first.json()["id"]
    assert client.post(
        f"/api/bookings/{cancelled_id}/cancel",
        headers=auth(owner_token),
    ).status_code == 200

    assert client.get("/api/bookings/admin").status_code == 401
    assert client.get(
        "/api/bookings/admin",
        headers=auth(owner_token),
    ).status_code == 403

    response = client.get(
        "/api/bookings/admin?page=1&page_size=1",
        headers=auth(admin_token),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert body["page"] == 1
    assert len(body["bookings"]) == 1
    assert body["bookings"][0]["customer_email"] == "owner@example.com"
    assert body["summary"] == {
        "total_bookings": 2,
        "confirmed_bookings": 1,
        "cancelled_bookings": 1,
        "confirmed_booking_value": "500.00",
    }

    filtered = client.get(
        "/api/bookings/admin?status=CANCELLED&search=FUTURE2027",
        headers=auth(admin_token),
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["bookings"][0]["status"] == "CANCELLED"
    assert filtered.json()["bookings"][0]["total_price"] == "1000.00"

    second_page = client.get(
        "/api/bookings/admin?page=2&page_size=1",
        headers=auth(admin_token),
    )
    assert second_page.status_code == 200
    assert second_page.json()["total"] == 2
    assert len(second_page.json()["bookings"]) == 1
