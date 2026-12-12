from pathlib import Path

from sqlalchemy import create_engine, text

env_path = Path(__file__).resolve().parents[1] / "backend" / ".env"
database_url = None
for line in env_path.read_text().splitlines():
    if line.strip() and not line.startswith("#") and "=" in line:
        key, value = line.strip().split("=", 1)
        if key == "DATABASE_URL":
            database_url = value.replace(
                "/event_ticket_booking",
                "/event_ticket_booking_e2e",
            )

if not database_url:
    raise RuntimeError("DATABASE_URL is missing")

engine = create_engine(database_url)
with engine.connect() as connection:
    capacity_errors = connection.execute(
        text(
            """
            SELECT e.id, e.event_code
            FROM events e
            WHERE e.available_seats < 0
               OR e.available_seats > e.total_seats
            """
        )
    ).all()
    invariant_errors = connection.execute(
        text(
            """
            SELECT e.id, e.event_code,
                   e.available_seats,
                   e.total_seats,
                   COALESCE(SUM(CASE WHEN b.status = 'CONFIRMED' THEN b.tickets ELSE 0 END), 0) AS confirmed
            FROM events e
            LEFT JOIN bookings b ON b.event_id = e.id
            GROUP BY e.id, e.event_code, e.available_seats, e.total_seats
            HAVING e.available_seats + COALESCE(SUM(CASE WHEN b.status = 'CONFIRMED' THEN b.tickets ELSE 0 END), 0) != e.total_seats
            """
        )
    ).all()

engine.dispose()
if capacity_errors or invariant_errors:
    raise SystemExit(
        f"Database consistency failed: capacity={capacity_errors}, invariant={invariant_errors}"
    )

print("Database consistency check passed")
