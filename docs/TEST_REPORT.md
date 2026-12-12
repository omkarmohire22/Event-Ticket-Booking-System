# Test Report

**Test date:** 2026-12-12

## Summary

| Area | Result |
|---|---|
| Backend pytest suite (SQLite default) | 50 passed, 2 PostgreSQL tests skipped |
| PostgreSQL concurrency integration | 2 passed |
| Backend Ruff lint | Passed |
| Backend Ruff format check | Passed |
| Backend statement coverage | Baseline 91% (672/737); current 91% (672/737) |
| Frontend Vitest suite | 7 passed |
| Frontend line coverage | Baseline 0.68% (3/438); current 30.13% (132/438) |
| Frontend production build | Passed |
| Frontend ESLint | Passed |
| Backend API health | Healthy |
| Frontend development server | HTTP 200 |
| Frontend production dependency audit | 0 vulnerabilities |

## Backend

Command:

```powershell
cd backend
.\\.venv\\Scripts\\python.exe -m pytest -q
.\\.venv\\Scripts\\python.exe -m pytest -q --cov=app --cov-report=term-missing
.\\.venv\\Scripts\\ruff.exe check src tests alembic
.\\.venv\\Scripts\\ruff.exe format --check src alembic/env.py
```

Result: **50 passed, 2 PostgreSQL-only tests skipped** by default. Coverage is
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

## Frontend

Commands:

```powershell
cd frontend
npm test
npm run test:coverage
npm run build
npm run lint
```

Result:

- Vitest: **7 passed**
- Coverage: **30.13% line coverage (132/438)**
- Production build: **passed**
- ESLint: **passed**
- `npm audit`: **0 vulnerabilities**, including development dependencies

The frontend tests cover currency formatting, successful login, ticket booking
and confirmation, cancellation and refresh, non-admin route protection, and
admin booking filtering.

Baseline coverage was backfilled by running the test selections present at the
start of this task against the current source. Frontend application source was
unchanged; the backend includes the intentional search-length boundary change.
Remaining frontend coverage gaps are listed in [CODE_REVIEW.md](./CODE_REVIEW.md).


## Runtime Smoke Test

- `GET /health` returned `{"status":"ok"}`
- Frontend at `http://127.0.0.1:5173` returned HTTP 200

## Notes

- Backend tests use isolated SQLite by default and do not modify the configured application database.
- A read-only PostgreSQL `SELECT 1` succeeded; expected tables exist and the
  applied Alembic revision matches the repository head.
- The frontend-origin CORS preflight returned HTTP 200 and allowed POST.
- PostgreSQL booking/cancellation races passed on a dedicated disposable
  database. Admin bootstrap migrations, first creation, idempotent rerun, and
  password hashing passed on a separate disposable PostgreSQL database.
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
