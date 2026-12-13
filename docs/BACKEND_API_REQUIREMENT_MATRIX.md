# Backend API Requirement Matrix

**API surface:** 18 operations enumerated from FastAPI OpenAPI
**Result:** All listed operations are covered by existing backend tests and/or the PostgreSQL-backed audit workflow.

| Method and path | Access | Requirement / boundary | Verification |
|---|---|---|---|
| `GET /health` | Public | Health response is available | `tests/test_health.py`; audit workflow |
| `POST /api/auth/register` | Public | Validate name/email/password, normalize email, reject duplicate email, never return password/hash | `tests/test_auth_register.py`; audit workflow |
| `POST /api/auth/login` | Public | Validate credentials and return an expiring bearer token; invalid credentials use a generic unauthorized response | `tests/test_auth_login.py`, `tests/test_jwt.py`; audit workflow |
| `GET /api/auth/me` | User or admin bearer token | Reject missing, malformed, expired, or unknown-user tokens; return database-backed user identity | `tests/test_authorization.py`, `tests/test_jwt.py`; audit workflow |
| `GET /api/auth/admin` | Admin | Reject non-admin users; role is checked from the database | `tests/test_authorization.py`; audit workflow |
| `GET /api/events` | Public | List upcoming events with bounded pagination | `tests/test_events.py`; audit workflow |
| `GET /api/events/search` | Public | Filter event name, venue, category, dates, and price; reject invalid ranges and oversized text; paginate | `tests/test_events.py`; audit workflow |
| `GET /api/events/{event_id}` | Public | Return event detail or 404 | `tests/test_events.py`; audit workflow |
| `POST /api/events` | Admin | Validate event fields and future date; initialize available capacity; reject duplicate event code | `tests/test_events.py`; audit workflow |
| `PUT /api/events/{event_id}` | Admin | Validate updates; do not reduce total capacity below already reserved tickets | `tests/test_events.py`; audit workflow |
| `DELETE /api/events/{event_id}` | Admin | Reject deletion when bookings exist; return 404 for a missing event | `tests/test_events.py`; audit workflow |
| `POST /api/events/{event_id}/add-seats` | Admin | Accept only positive seat increments and update total/available capacity | `tests/test_events.py`; audit workflow |
| `POST /api/events/{event_id}/book` | User or admin bearer token | Validate positive integer quantity, event time and capacity; lock event row, snapshot price, and replay matching idempotency keys | `tests/test_booking.py`, `tests/test_postgres_booking_concurrency.py`; audit workflow |
| `GET /api/bookings/me` | User or admin bearer token | Return only the current user's booking history | `tests/test_booking.py`; audit workflow |
| `GET /api/bookings/admin` | Admin | Filter, search, paginate and summarize bookings | `tests/test_booking.py`; audit workflow |
| `POST /api/bookings/{booking_id}/cancel` | Booking owner | Reject other owners, duplicate cancellation, and cancellation after event start; restore seats once | `tests/test_booking.py`, `tests/test_postgres_booking_concurrency.py`; audit workflow |
| `GET /api/admin/events` | Admin | Include historical inventory and support search/pagination | `tests/test_events.py`; audit workflow |
| `GET /api/admin/dashboard` | Admin | Report event, booking, confirmed-ticket, cancellation, and upcoming-seat aggregates | `tests/test_events.py`; PostgreSQL-backed audit workflow |

## Cross-cutting requirements

| Requirement | Status | Evidence |
|---|---|---|
| Boundary validation | Pass | Pydantic request/query models and route parameter constraints; invalid request cases return 422 |
| Authentication | Pass | Signed HS256 JWTs, expiry validation, database-backed user lookup |
| Authorization | Pass | Admin dependencies and booking ownership checks |
| Password storage | Pass | Recommended Argon2 hashing; password material is not returned |
| Booking concurrency | Pass | Four PostgreSQL race tests pass; row-locking protects capacity and cancellation invariants |
| Booking idempotency | Pass | Same-key retry returns the original booking; mismatched payload is rejected |
| Persistence constraints | Pass | Uniqueness, role and seat-bound constraints are covered by model tests |
| Migration state | Pass | Alembic current revision and sole head are `4f6d2a9c1b73` |
| Dependency advisories | Pass | `pip-audit` reports none for runtime/development requirements; `npm audit` reports none |
| Production transport/security headers | Deployment verification required | TLS, HTTPS, CSP/HSTS and production CORS/API URL are not established by unit tests |
| Authentication rate limiting | Remaining | Login and registration currently have no application-level rate limiter |
| Token storage/revocation | Remaining decision | Frontend stores access JWT in `localStorage`; logout clears browser state but does not revoke a signed token server-side |
