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
def event_client():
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
        user = User(name="User", email="user@example.com", password_hash="unused", role="USER")
        admin = User(name="Admin", email="admin@example.com", password_hash="unused", role="ADMIN")
        db.add_all([user, admin])
        db.commit()
        db.refresh(user)
        db.refresh(admin)
        user_token = create_access_token(user.id, "USER")
        admin_token = create_access_token(admin.id, "ADMIN")

    try:
        with TestClient(app) as client:
            yield client, engine, user_token, admin_token
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def event_payload(code: str = "MUSIC2027") -> dict:
    date_time = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    return {
        "event_code": code,
        "name": "Music Concert",
        "venue": "Mumbai",
        "category": "concert",
        "date_time": date_time,
        "ticket_price": 499,
        "total_seats": 500,
    }


def test_create_event_requires_admin_and_initializes_seats(event_client):
    client, _, user_token, admin_token = event_client

    assert client.post("/api/events", json=event_payload(), headers=auth(user_token)).status_code == 403
    assert client.post("/api/events", json=event_payload()).status_code == 401

    response = client.post("/api/events", json=event_payload(), headers=auth(admin_token))
    assert response.status_code == 201
    assert response.json()["available_seats"] == 500
    assert response.json()["total_seats"] == 500


def test_duplicate_event_code_is_rejected(event_client):
    client, _, _, admin_token = event_client
    assert client.post("/api/events", json=event_payload(), headers=auth(admin_token)).status_code == 201
    response = client.post("/api/events", json=event_payload(), headers=auth(admin_token))
    assert response.status_code == 409


def test_list_and_search_filters_upcoming_events(event_client):
    client, _, user_token, admin_token = event_client
    first = event_payload("MUSIC2027")
    assert client.post("/api/events", json=first, headers=auth(admin_token)).status_code == 201

    listed = client.get("/api/events", headers=auth(user_token))
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    searched = client.get(
        "/api/events/search",
        params={"name": "Music", "venue": "Mumbai", "category": "concert", "min_price": 200, "max_price": 1000},
        headers=auth(user_token),
    )
    assert searched.status_code == 200
    assert searched.json()["total"] == 1

    none = client.get("/api/events/search?name=Nope", headers=auth(user_token))
    assert none.status_code == 200
    assert none.json() == {"total": 0, "events": []}


def test_list_search_and_detail_are_public(event_client):
    client, _, _, admin_token = event_client
    created = client.post(
        "/api/events",
        json=event_payload("PUBLIC2027"),
        headers=auth(admin_token),
    )
    assert created.status_code == 201
    event_id = created.json()["id"]

    assert client.get("/api/events").status_code == 200
    assert client.get("/api/events/search", params={"name": "Music"}).status_code == 200
    assert client.get(f"/api/events/{event_id}").status_code == 200


@pytest.mark.parametrize("parameter", ["name", "venue", "category"])
def test_event_search_text_is_limited_to_200_characters(event_client, parameter):
    client, _, user_token, _ = event_client
    headers = auth(user_token)

    accepted = client.get(
        "/api/events/search",
        params={parameter: "x" * 200},
        headers=headers,
    )
    rejected = client.get(
        "/api/events/search",
        params={parameter: "x" * 201},
        headers=headers,
    )

    assert accepted.status_code == 200
    assert rejected.status_code == 422


def test_update_recalculates_available_seats_and_rejects_below_bookings(event_client):
    client, engine, _, admin_token = event_client
    created = client.post("/api/events", json=event_payload("UPDATE2027"), headers=auth(admin_token))
    event_id = created.json()["id"]

    with Session(engine) as db:
        event = db.scalar(select(Event).where(Event.id == event_id))
        user = db.scalar(select(User).where(User.role == "USER"))
        event.available_seats = 400
        db.add(Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=100,
            ticket_price_at_booking=Decimal("499.00"),
            total_price=Decimal("49900.00"),
            status="CONFIRMED",
        ))
        db.commit()

    updated = client.put(
        f"/api/events/{event_id}",
        json={"name": "Updated Concert", "total_seats": 450},
        headers=auth(admin_token),
    )
    assert updated.status_code == 200
    assert updated.json()["total_seats"] == 450
    assert updated.json()["available_seats"] == 350

    rejected = client.put(
        f"/api/events/{event_id}",
        json={"total_seats": 99},
        headers=auth(admin_token),
    )
    assert rejected.status_code == 422


def test_delete_rejects_booked_event_and_delete_requires_admin(event_client):
    client, engine, user_token, admin_token = event_client
    created = client.post("/api/events", json=event_payload("DELETE2027"), headers=auth(admin_token))
    event_id = created.json()["id"]

    assert client.delete(f"/api/events/{event_id}", headers=auth(user_token)).status_code == 403

    with Session(engine) as db:
        event = db.scalar(select(Event).where(Event.id == event_id))
        user = db.scalar(select(User).where(User.role == "USER"))
        db.add(Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=1,
            ticket_price_at_booking=Decimal("499.00"),
            total_price=Decimal("499.00"),
            status="CONFIRMED",
        ))
        db.commit()

    assert client.delete(f"/api/events/{event_id}", headers=auth(admin_token)).status_code == 409


def test_add_seats_increases_both_capacity_and_availability(event_client):
    client, _, _, admin_token = event_client
    created = client.post("/api/events", json=event_payload("SEATS2027"), headers=auth(admin_token))
    event_id = created.json()["id"]

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=auth(admin_token),
    )
    assert response.status_code == 200
    assert response.json()["event"]["total_seats"] == 550
    assert response.json()["event"]["available_seats"] == 550


def test_event_detail_includes_saved_description_banner_organizer_and_policies(
    event_client,
):
    client, _, user_token, admin_token = event_client
    payload = {
        **event_payload("DETAIL2027"),
        "description": "A full evening of live music.",
        "banner_image_url": "https://example.com/events/music.jpg",
        "organizer_name": "Gather Events",
        "organizer_contact": "events@example.com",
        "policies": "Tickets are non-transferable.",
    }
    created = client.post("/api/events", json=payload, headers=auth(admin_token))
    event_id = created.json()["id"]

    response = client.get(f"/api/events/{event_id}", headers=auth(user_token))

    assert response.status_code == 200
    assert response.json()["description"] == payload["description"]
    assert response.json()["banner_image_url"] == payload["banner_image_url"]
    assert response.json()["organizer_name"] == payload["organizer_name"]
    assert response.json()["organizer_contact"] == payload["organizer_contact"]
    assert response.json()["policies"] == payload["policies"]
    assert client.get("/api/events/999999", headers=auth(user_token)).status_code == 404


def test_admin_inventory_includes_past_events_and_dashboard_uses_database_totals(
    event_client,
):
    client, engine, user_token, admin_token = event_client
    upcoming = client.post(
        "/api/events",
        json=event_payload("ADMINUPCOMING2027"),
        headers=auth(admin_token),
    )
    upcoming_id = upcoming.json()["id"]
    with Session(engine) as db:
        past = Event(
            event_code="ADMINPAST2020",
            name="Past Event",
            venue="Pune",
            category="Conference",
            date_time=datetime.now(timezone.utc) - timedelta(days=2),
            ticket_price=Decimal("100.00"),
            total_seats=4,
            available_seats=4,
        )
        db.add(past)
        db.commit()
        db.refresh(past)
        past_id = past.id

    first_booking = client.post(
        f"/api/events/{upcoming_id}/book",
        json={"tickets": 2},
        headers=auth(user_token),
    )
    cancelled_booking = client.post(
        f"/api/events/{upcoming_id}/book",
        json={"tickets": 1},
        headers=auth(user_token),
    )
    assert first_booking.status_code == cancelled_booking.status_code == 201
    assert (
        client.post(
            f"/api/bookings/{cancelled_booking.json()['id']}/cancel",
            headers=auth(user_token),
        ).status_code
        == 200
    )

    assert client.get("/api/admin/events").status_code == 401
    assert client.get("/api/admin/events", headers=auth(user_token)).status_code == 403
    inventory = client.get("/api/admin/events", headers=auth(admin_token))
    assert inventory.status_code == 200
    assert inventory.json()["total"] == 2
    assert {item["id"] for item in inventory.json()["events"]} == {upcoming_id, past_id}

    public = client.get("/api/events", headers=auth(user_token))
    assert [item["id"] for item in public.json()["events"]] == [upcoming_id]

    dashboard = client.get("/api/admin/dashboard", headers=auth(admin_token))
    assert dashboard.status_code == 200
    assert dashboard.json() == {
        "total_events": 2,
        "upcoming_events": 1,
        "total_bookings": 2,
        "confirmed_tickets_sold": 2,
        "available_seats": 498,
        "cancelled_bookings": 1,
    }
