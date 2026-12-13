# Backend Audit

**Audit date:** 2026-12-12  
**Scope:** `backend/src/app`, Alembic files, backend tests and environment examples. This is an audit only; no application code was changed.

## Backend architecture

The backend uses a FastAPI application (`app/app.py`, exported by
`app/main.py`), API routes, service layer, repository layer, SQLAlchemy ORM,
and PostgreSQL. Pydantic schemas validate requests and define responses.
Alembic loads the same SQLAlchemy metadata for migrations.

## Endpoint matrix

| Method and route | Access control | Result/evidence | Tests |
|---|---|---|---|
| `POST /api/auth/register` | Public | Creates regular user, hashes password, returns `201`; duplicate email maps to `409`. | Registration and authorization tests; included in 50 passing backend tests. |
| `POST /api/auth/login` | Public | Verifies password, returns Bearer JWT, token type, expiry and user; invalid credentials return `401`. | Login/JWT tests. |
| `GET /api/auth/me` | Authenticated | Resolves token subject against current database user; invalid/expired/missing token returns `401`. | Authorization/JWT tests. |
| `GET /api/auth/admin` | Admin | Example admin guard endpoint; normal user returns `403`. | Authorization tests. |
| `POST /api/events` | Admin | Creates event and initializes available seats from capacity; duplicate code returns `409`. | Event tests. |
| `GET /api/events` | Authenticated | Returns paginated upcoming events (`total`, `events`). | Event tests. |
| `GET /api/events/search` | Authenticated | Name, venue, category, UTC date range, price range and pagination; invalid range / overlong text returns `422`. | Event tests cover filters, empty result and text length. |
| `PUT /api/events/{event_id}` | Admin | Updates event; capacity change preserves number of already-booked seats; rejects capacity below booked count. | Event tests. |
| `DELETE /api/events/{event_id}` | Admin | Deletes only if there are no booking records; missing/used event errors are translated through `AppError`. | Event tests. |
| `POST /api/events/{event_id}/add-seats` | Admin | Adds positive seat count to total and available seats. | Event tests. |
| `POST /api/events/{event_id}/book` | Authenticated | Strict positive integer tickets; rejects past/missing/insufficient-seat event; stores price snapshot and decrements seats within one transaction. | Booking tests; race tests exist and are recorded as passing separately. |
| `GET /api/bookings/me` | Authenticated | Returns only current user's bookings with event details and history retained after cancellation. | Booking tests. |
| `POST /api/bookings/{booking_id}/cancel` | Booking owner | Locks booking and event, rejects wrong owner/duplicate/started event, restores seats and marks cancelled atomically. | Booking tests; concurrent cancellation test recorded separately. |
| `GET /api/bookings/admin` | Admin | Paginated booking records and aggregate totals/value; supports status/date/search filters. | Booking tests. |
| `GET /health` | Public | Returns `{"status":"ok"}`. Direct audit check returned HTTP 200. | Health test. |

No required assessment endpoint is missing. The extra `/api/auth/admin` and
`/api/bookings/admin` routes do not replace required endpoints.

## Business rules and transaction integrity

| Rule | Implementation and evidence | Assessment |
|---|---|---|
| Unique event code | Unique DB index plus service duplicate check; create/update routes translate domain errors. | Implemented and tested. |
| Positive integer quantity | `BookingCreate.tickets` uses strict integer validation and `gt=0`. | Implemented; zero/fractional cases tested. |
| No over-capacity booking | Event row is selected `FOR UPDATE`; availability is checked before decrement and booking insert. | Transactional implementation. PostgreSQL race tests exist. |
| No booking after event start | Service compares UTC-normalized event time with current UTC. | Implemented and tested. |
| Booking fields and price snapshot | Booking model holds user/event IDs, tickets, price at purchase, total, status and timestamp. | Implemented and tested. |
| Owner-only cancellation | Current user ID checked against booking owner before changing records. | Implemented and tested. |
| Cancellation before event start | Event is locked and checked before cancellation. | Implemented and tested. |
| No duplicate cancellation | Existing cancelled status is rejected. | Implemented and tested. |
| Restore seats and retain history | Same transaction updates booking state and event available seats; booking row is not deleted. | Implemented and tested. |
| Concurrent booking/cancellation | PostgreSQL `FOR UPDATE` row locks; two integration tests use concurrent requests and assert final rows/capacity. | Test report records 2 passes on disposable PostgreSQL; this audit's default run skipped both because `TEST_DATABASE_URL` was unset. |
| DB guardrails | Unique email/event code, role/status/quantity/price/capacity checks, foreign keys with `RESTRICT`, indexes and numeric precision. | Present in model and initial migration. |

Transactions are committed by repository save operations; exceptions roll back
booking and user writes. Event commits are caught by relevant routes where
integrity failures need an HTTP response. The PostgreSQL migration was inspected
and a read-only query confirmed revision `e9df62388110` is applied and is the
repository head.

## Authentication and security

- Passwords use `pwdlib`'s recommended password hashing and are verified during
  login; password hash is not part of user response schemas.
- `JWT_SECRET_KEY` is a required `SecretStr` with a 32-character minimum; the
  earlier predictable signing-key fallback is absent.
- JWT decode verifies configured algorithm and expiry. The current user is
  reloaded from the database, and admin access is based on the database role,
  not solely on a client-supplied role.
- User and event queries are built with SQLAlchemy expressions and bound
  parameters; no raw string SQL interpolation was found in the app query paths.
- CORS allows the configured origin list. `.env.example` uses local frontend
  origins and placeholder secrets.
- No application-level request rate limiting or structured security/audit
  logging was found. Login/registration rate limiting is a production-hardening
  recommendation.
- Environment secrets are represented as placeholders in `.env.example`; the
  actual local `.env` was not displayed or included in this report.
- `pip-audit` is reported clean in `docs/TEST_REPORT.md`; that dependency audit
  result was not rerun as part of this source audit.

## Database and migration

The schema has `users`, `events`, and `bookings`. Email and event code are
unique; foreign keys are restricted on deletion; event capacity and booking
quantity/status are constrained; monetary columns use `NUMERIC(10,2)`.
There is a single initial migration, `e9df62388110`, and the database's
read-only migration version query matched it.

The live database check only ran `SELECT 1`, read `current_database()`, and read
`alembic_version`. No writes were performed.

## Test evidence and gaps

Direct audit run:

```text
backend: 50 passed, 2 skipped
Ruff check: passed
Ruff format --check: passed (33 files)
```

Both skipped tests are marked `postgres` and require `TEST_DATABASE_URL`. The
repository test report records a separate successful run of both tests against
a dedicated disposable PostgreSQL database and 91% statement coverage
(672/737); coverage was not rerun for this audit.

Existing backend tests cover registration/login, JWT, authorization, event
CRUD/search, booking/cancellation, model constraints, admin booking listing,
admin bootstrap, and concurrency test definitions. The current audit did not
repeat the destructive-schema PostgreSQL race suite; no application data was
changed.

## Backend findings

1. **Concurrency test evidence depends on a separate database configuration.**
   Tests skip safely by default; ensure the assessment evidence retains the
   separate PostgreSQL test report and never point `TEST_DATABASE_URL` at the
   normal application database.
2. **Some public error handling is generic by design.** Unexpected internal
   errors remain FastAPI server errors; ensure production logging/monitoring is
   configured at deployment.
3. **No throttling is implemented.** Add edge/application rate limiting before
   exposing authentication to public traffic.
4. **No missing required backend endpoint or core booking/cancellation rule was
   found in source review.**

See [missing features and priorities](MISSING_FEATURES.md) for action items.
