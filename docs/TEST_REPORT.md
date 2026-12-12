# Test Report

**Test date:** 2026-12-12

## Summary

| Area | Result |
|---|---|
| Backend pytest suite | 47 passed |
| Backend Ruff lint | Passed |
| Backend Ruff format check | Passed |
| Frontend Vitest suite | 2 passed |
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
.\\.venv\\Scripts\\ruff.exe check src tests alembic
.\\.venv\\Scripts\\ruff.exe format --check src alembic/env.py
```

Result: **47 passed**, with one Starlette deprecation warning. Ruff lint and
format checks pass.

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
npm run build
npm run lint
```

Result:

- Vitest: **2 passed**
- Production build: **passed**
- ESLint: **passed**
- `npm audit --omit=dev`: **0 vulnerabilities**

The frontend test suite validates currency formatting and invalid-value fallback. The implementation was also inspected for event sold-out/started-state controls and booking cancellation eligibility.

Coverage percentages were not collected in the baseline or the current run.

The full development dependency audit reports three advisories in the Vitest
dependency tree (one moderate, two critical); see [CODE_REVIEW.md](./CODE_REVIEW.md).

## Runtime Smoke Test

- `GET /health` returned `{"status":"ok"}`
- Frontend at `http://127.0.0.1:5173` returned HTTP 200

## Notes

- Backend tests use isolated SQLite test databases and do not modify the configured PostgreSQL database.
- A read-only PostgreSQL `SELECT 1` succeeded; expected tables exist and the
  applied Alembic revision matches the repository head.
- The frontend-origin CORS preflight returned HTTP 200 and allowed POST.
- Admin bootstrap behavior is covered with isolated SQLite service tests; no
  write was performed against the configured PostgreSQL database.
- PostgreSQL-specific row-locking behavior is not covered by the SQLite suite.
- A fresh `npm ci` could not be completed in this environment: the workspace
  install was blocked by a running Vite process holding `esbuild.exe`, and an
  isolated retry exhausted the available disk space. The existing installation
  was restored with `npm install`, after which frontend tests and lint passed.
- Browser binary installation was not completed because the environment reported insufficient disk space. The existing login and registration desktop screenshots remain in `screenshots/`.
