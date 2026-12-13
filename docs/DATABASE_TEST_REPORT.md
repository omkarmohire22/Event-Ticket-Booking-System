# Database Test Report

**Verification date:** 2026-12-13

## Results

| Check | Result |
|---|---|
| Full backend suite using the isolated default SQLite test setup | **81 passed, 4 skipped** |
| Focused database models, database isolation, booking, and concurrency selection | **29 passed, 4 skipped** |
| PostgreSQL concurrency cases in this run | Skipped; `TEST_DATABASE_URL` was not configured |
| Application/development database mutations | None |

The four skips are the PostgreSQL-only concurrency tests. Backend tests use an
in-memory SQLite database by default and do not require or mutate the
application database.

## Commands

Run from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m pytest -q tests/test_database_models.py tests/test_database_isolation.py tests/test_booking.py tests/test_postgres_booking_concurrency.py
```

Run the PostgreSQL-only concurrency tests only with `TEST_DATABASE_URL` set to
a fresh, empty, disposable PostgreSQL database:

```powershell
$env:TEST_DATABASE_URL = "postgresql+psycopg://<user>:<password>@127.0.0.1:5432/<disposable-test-db>"
.\.venv\Scripts\python.exe -m pytest -m postgres -q
```

The test fixture refuses a database that contains tables and cleans up the
tables it creates. Do not point it at development or production data.

## Database behaviors covered

- Model constraints for unique identifiers, valid booking counts, prices,
  roles, and event seat bounds
- Test-database isolation checks that prevent tests from targeting the
  configured application database
- Booking seat deductions, capacity rejection, and seat restoration on
  cancellation
- Booking consistency under the default SQLite API test setup

PostgreSQL row-locking and concurrent last-seat behavior require the
PostgreSQL-only run above. They are **not claimed as verified by this run**.
The prior PostgreSQL report recorded four concurrency tests passing on a
separate disposable database, but that result is historical and was not
repeated here.

For table relationships and the entity model, see
[DATABASE_DESIGN.md](./DATABASE_DESIGN.md).
