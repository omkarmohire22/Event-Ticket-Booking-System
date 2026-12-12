# Test Report

**Latest verification date:** 2026-12-13

## Summary

| Area | Result |
|---|---|
| Backend pytest suite (SQLite default) | 68 passed, 4 PostgreSQL tests skipped |
| PostgreSQL concurrency integration | Not run in this verification; requires a dedicated disposable database |
| Backend Ruff lint | Passed |
| Backend Ruff format check | Passed for `src` and `alembic/env.py`; new migration also checked |
| Backend pip-audit (runtime and dev requirements) | Not rerun |
| Backend statement coverage | Not rerun |
| Frontend Vitest suite | 69 passed (9 test files) |
| Frontend line coverage | Not rerun |
| Frontend production build | Passed (`tsc -b` and Vite) |
| Frontend ESLint | Passed |
| FastAPI health endpoint via `TestClient` | Passed (HTTP 200) |
| Alembic | One head (`4f6d2a9c1b73`); offline PostgreSQL SQL generation passed; migration not applied |
| PostgreSQL application database | Not tested in this verification |
| Live Uvicorn/browser/API workflows | Not tested in this verification |

## Current Verification Run

The backend and frontend commands above were run from their respective project
directories using the existing local environments. Backend tests use isolated
SQLite; the four PostgreSQL concurrency tests were skipped. The FastAPI health
endpoint passed through `TestClient`; no live Uvicorn or browser workflow was
run. Frontend tests, lint, and production build passed. The PostgreSQL
migration was inspected via offline SQL generation only; no application
database writes were made.

## Previous Verification Snapshot

The command results in the following Backend, Frontend, Runtime Smoke Test, and
Notes sections are the previously recorded verification snapshot. Current
follow-up test/build/lint results are listed under Essential Booking
Improvements Follow-up below.

### Backend

Command:

```powershell
cd backend
.\\.venv\\Scripts\\python.exe -m pytest -q
.\\.venv\\Scripts\\python.exe -m pytest -q --cov=app --cov-report=term-missing
.\\.venv\\Scripts\\ruff.exe check src tests alembic
.\\.venv\\Scripts\\ruff.exe format --check src alembic/env.py
```

Earlier result: **50 passed, 2 PostgreSQL-only tests skipped** by default. Coverage is
**91% statement coverage (672/737)**. Ruff lint and format checks pass. The
separately marked concurrency suite passed **2 tests** against a disposable
PostgreSQL database.

Coverage areas include:

- Registration, login, JWT, and authorization
- Admin event operations and seat addition
- Event filtering and pagination
- Booking quantity and seat validation
- Past-event rejection
- Price snapshots and database updates
- Owner-only cancellation and duplicate-cancellation rejection
- Cancelled-seat restoration
- Database model constraints
- Admin bootstrap is idempotent and does not promote or overwrite an account
- Missing/short JWT secrets are rejected without echoing secret input

### Frontend

Commands:

```powershell
cd frontend
npm test
npm run test:coverage
npm run build
npm run lint
```

Result:

- Vitest: **17 passed** across four test files
- Coverage: **58.13% line coverage (318/547)**
- Production build: **passed**
- ESLint: **passed**
- `npm audit`: **0 vulnerabilities**, including development dependencies
- `pip-audit -r requirements.txt` and `pip-audit -r requirements-dev.txt`:
  **0 known vulnerabilities**.

The frontend tests cover currency formatting, registration policy, search
debounce and name/venue query merging, successful login, ticket booking and
confirmation rehydration, cancellation and seat refresh messaging, dialog
keyboard behavior, mobile menu state, image fallback, non-admin route
protection, and admin booking filtering.

The most recent coverage run includes earlier frontend behavior and API-client
tests; the latest 65-test follow-up run did not collect coverage. Browser
viewport checks at 320px, 375px, 768px, 1024px, and 1280px found
no horizontal page overflow on the events error/empty state. The API was
unavailable during that browser check, so no live event or booking workflow
was verified.

Remaining frontend coverage gaps are listed in [CODE_REVIEW.md](./CODE_REVIEW.md).

### Runtime Smoke Test

- `GET /health` returned `{"status":"ok"}`
- Frontend at `http://127.0.0.1:5173` returned HTTP 200

## Notes

- Backend tests use isolated SQLite by default and do not modify the configured application database.
- The previous report's read-only PostgreSQL check found expected tables and
  an applied Alembic revision matching the then-current repository head. The
  new migration was not applied or tested against a database in this follow-up.
- The frontend-origin CORS preflight returned HTTP 200 and allowed POST.
- The previous report recorded PostgreSQL booking/cancellation races passing
  on a dedicated disposable database. The latest four-test concurrency suite
  was not run because no `TEST_DATABASE_URL` was supplied. Admin bootstrap
  migrations, first creation, idempotent rerun, and password hashing passed
  on a separate disposable PostgreSQL database in the previous run.
- No writes were made to the configured application database. The two
  task-created disposable PostgreSQL databases were left in place rather than
  deleted without approval:
  `event_ticket_booking_copilot_concurrency_20261212` is empty after test
  cleanup; `event_ticket_booking_copilot_admin_20261212` retains its migrated
  schema and one test admin.
- A fresh `npm ci` could not be completed in this environment: the workspace
  install was blocked by a running Vite process holding `esbuild.exe`, and an
  isolated retry exhausted the available disk space. The existing installation
  was restored with `npm install`, after which frontend tests and lint passed.
- Browser binary installation was not completed because the environment reported insufficient disk space. The existing login and registration desktop screenshots remain in `screenshots/`.

## Essential Booking Improvements Follow-up

The latest follow-up run verifies the implementation of optional booking
idempotency keys, saved event detail metadata, admin historical inventory and
operational metrics, booking-ID/status filtering, and print-friendly
confirmations:

- Backend: **61 passed, 4 skipped** using the isolated SQLite test suite.
- Frontend: **65 passed** across eight Vitest files.
- Frontend production build and ESLint: **passed**.
- Ruff lint: **passed**; formatting check passed for the changed source files
  and new migration.
- Alembic reports `4f6d2a9c1b73` as the migration head, and offline PostgreSQL
  SQL generation succeeded. The migration was not applied to a database.
- A live browser/API smoke test ran with the FastAPI backend and Vite frontend
  against a temporary isolated SQLite database. It verified user login, event
  listing/detail metadata, booking creation (201), same-key replay (200 with
  the same booking), cancellation and seat restoration, then administrator
  login, inventory, and dashboard metrics. Historical-event inclusion was
  verified by backend tests. The database was created
  from current SQLAlchemy metadata, not by applying the new migration.
- The live test exposed and verified a fix for administrator login redirecting
  to `/events`; authenticated administrators now land on `/admin`, covered by
  a state-updating frontend regression test.
- The PostgreSQL booking/cancellation race suite could not be executed because
  `TEST_DATABASE_URL` was not supplied. It requires a dedicated, empty,
  disposable PostgreSQL database and must not be pointed at the application
  database.

The added focused coverage checks same-key retry replay and mismatched-payload
conflict, rollback after a simulated booking commit failure, event metadata
round-tripping, historical admin inventory, operational metric accuracy,
frontend retry-key reuse, booking-reference search/status filtering, event
metadata presentation, and confirmation details.
