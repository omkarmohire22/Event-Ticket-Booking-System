# Backend and Integration Test Report

**Verification date:** 2026-12-13

## Results

| Check | Result |
|---|---|
| Baseline backend suite before the audit fix | 68 passed, 4 skipped |
| Final backend suite | **70 passed, 4 skipped** |
| Backend statement coverage | **91% (811/891)** |
| PostgreSQL concurrency suite | **4 passed** on a fresh isolated disposable database |
| Focused database-URL guard regression tests | **2 passed** |
| Ruff lint | Passed |
| Ruff format check | Passed for backend source, Alembic environment, and modified test files |
| Alembic migration | `upgrade head` succeeded; current revision and sole head: `4f6d2a9c1b73` |
| PostgreSQL-backed API workflow | Passed for the exercised registration, auth, event, admin, booking, cancellation, and persistence paths |
| Frontend Vitest | **71 passed** |
| Frontend production build | Passed (`tsc -b` and Vite) |
| Frontend ESLint | Passed |
| `pip-audit -r requirements.txt` | No known vulnerabilities found |
| `pip-audit -r requirements-dev.txt` | No known vulnerabilities found |
| `npm audit` | 0 vulnerabilities |

## Commands

Run backend unit/integration tests and coverage from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term -q
```

Run the PostgreSQL-only suite with `TEST_DATABASE_URL` pointed at a fresh,
empty, disposable PostgreSQL database:

```powershell
.\.venv\Scripts\python.exe -m pytest -m postgres -q
```

Run frontend checks from `frontend`:

```powershell
npm test
npm run build
npm run lint
```

Dependency scans were run against both backend requirement files and the
frontend lockfile. `pip-audit` emitted a local cache-permission warning, but
both requirement scans completed successfully and reported no known
vulnerabilities.

## Test-database regression (TDD)

The new test first failed against the original raw-string comparison: two
different PostgreSQL URL spellings for the same database passed the guard.
After changing the test-only guard to compare parsed database identities, both
driver/credential and local-host/default-port alias cases pass. The final
backend suite includes these two regression cases.

The four concurrency tests were run separately against a new disposable
PostgreSQL database. The test fixture created its test schema and removed that
schema at fixture cleanup; the empty database was retained rather than
dropped. The migration-backed API workflow used a separate disposable database.
No application database was modified.

## End-to-end workflow

The workflow exercised public health/event endpoints; registration, duplicate
registration, login, current-user lookup, invalid tokens, user/admin
authorization; event create/search/detail/update/seat changes; booking
validation, capacity rejection, price snapshots, idempotency, history,
ownership, cancellation, and admin summaries. PostgreSQL state was checked
against the API for available-seat and booking aggregates. Past-event booking
and cancellation were rejected, and an event with bookings could not be
deleted.

One initial workflow assertion expected an available-seat increase of 14
instead of 15 after adding one seat and creating a second event. The persisted
state and API dashboard both showed the correct value; the assertion was
corrected and seven follow-up API/persistence checks passed. This was a test
expectation error, not an application behavior defect.

## Notes and limits

- Four PostgreSQL tests are expected to skip in the default SQLite suite; all
  four passed when explicitly run against PostgreSQL.
- The repository-root `npm test` script is a placeholder that exits with
  “no test specified.” The actual frontend test script is
  `npm test` from the `frontend` directory, which passed all 71 tests.
- The separate [E2E_TEST_REPORT.md](../E2E_TEST_REPORT.md) records a previous
  16/16 Playwright run. The browser suite was not rerun during this audit.
- Coverage is statement coverage for the backend application package; it does
  not measure deployment configuration or browser security controls.
