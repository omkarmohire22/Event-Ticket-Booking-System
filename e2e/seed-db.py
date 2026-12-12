import os
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

env_path = Path(__file__).resolve().parents[1] / "backend" / ".env"
for line in env_path.read_text().splitlines():
    if line.strip() and not line.startswith("#") and "=" in line:
        key, value = line.strip().split("=", 1)
        if key == "DATABASE_URL":
            os.environ["DATABASE_URL"] = value.replace(
                "/event_ticket_booking",
                "/event_ticket_booking_e2e",
            )
        if key == "JWT_SECRET_KEY":
            os.environ["JWT_SECRET_KEY"] = value

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.config.database import engine
from app.db.base import Base
from app.db.models import Booking, Event, User
from app.utils.security import get_password_hash


def seed() -> None:
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.execute(delete(Booking))
        db.execute(delete(Event))
        db.execute(delete(User))

        admin = User(
            name="E2E Administrator",
            email="admin@example.com",
            password_hash=get_password_hash("Admin123!"),
            role="ADMIN",
        )
        user = User(
            name="E2E User",
            email="user@example.com",
            password_hash=get_password_hash("User123!"),
            role="USER",
        )
        db.add_all([admin, user])
        db.flush()

        now = datetime.now(timezone.utc)
        db.add_all(
            [
                Event(
                    event_code="E2E-CONCERT",
                    name="E2E Concert",
                    venue="Mumbai Arena",
                    category="Concert",
                    date_time=now + timedelta(days=30),
                    description="A seeded end-to-end concert.",
                    ticket_price=Decimal("499.00"),
                    total_seats=100,
                    available_seats=100,
                ),
                Event(
                    event_code="E2E-LAST-SEAT",
                    name="E2E Last Seat",
                    venue="Pune Hall",
                    category="Sports",
                    date_time=now + timedelta(days=14),
                    description="One remaining seat for concurrency testing.",
                    ticket_price=Decimal("250.00"),
                    total_seats=1,
                    available_seats=1,
                ),
                Event(
                    event_code="E2E-SOLD-OUT",
                    name="E2E Sold Out",
                    venue="Delhi Dome",
                    category="Theatre",
                    date_time=now + timedelta(days=20),
                    description="A seeded sold-out event.",
                    ticket_price=Decimal("750.00"),
                    total_seats=0,
                    available_seats=0,
                ),
                Event(
                    event_code="E2E-PAST",
                    name="E2E Past Event",
                    venue="Old Stadium",
                    category="Sports",
                    date_time=now - timedelta(days=1),
                    description="A seeded past event.",
                    ticket_price=Decimal("100.00"),
                    total_seats=10,
                    available_seats=10,
                ),
            ]
        )
        db.commit()


if __name__ == "__main__":
    seed()
