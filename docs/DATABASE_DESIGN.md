# Database Design

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    EVENTS ||--o{ BOOKINGS : receives

    USERS {
        int id PK
        varchar255 name
        varchar320 email UK
        varchar255 password_hash
        varchar20 role
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTS {
        int id PK
        varchar32 event_code UK
        varchar255 name
        varchar255 venue
        varchar100 category
        timestamptz date_time
        numeric10_2 ticket_price
        int total_seats
        int available_seats
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        int id PK
        int user_id FK
        int event_id FK
        int tickets
        numeric10_2 ticket_price_at_booking
        numeric10_2 total_price
        varchar20 status
        timestamptz booked_at
        timestamptz updated_at
    }
```

## Relationships

- A user can have zero or more bookings.
- An event can have zero or more bookings.
- Every booking belongs to exactly one user and exactly one event.
- Foreign keys use `RESTRICT` so referenced users or events cannot be deleted while bookings exist.

## Important Columns

- `ticket_price_at_booking` preserves the price paid even if the event's current price changes.
- `total_seats` represents the original capacity, while `available_seats` represents remaining capacity.
- A unique email prevents duplicate user accounts.
- A unique event code provides a stable public identifier.
- Cancelled bookings remain in the database for audit and history.
