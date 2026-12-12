# Event Ticket Booking System

An event discovery, ticket booking, and administration application built with FastAPI,
SQLAlchemy, PostgreSQL, React, TypeScript, Vite, and Tailwind CSS.

## Features

- User registration and login with JWT authentication
- Role-based access for regular users and administrators
- Event creation, editing, deletion, search, filtering, and seat management
- Event descriptions, banners, organizer details, and event policies
- Transaction-safe ticket booking, retry idempotency, and seat restoration on cancellation
- Booking history with reference search, status filters, and printable confirmations
- Administrator inventory including past events and operational dashboard counts
- Responsive React interface

## Architecture

```text
React + TypeScript
        |
        | REST API and Bearer JWT
        v
FastAPI route handlers
        |
        v
Service layer
        |
        v
SQLAlchemy
        |
        v
PostgreSQL
```

## Prerequisites

- Python 3.11 or newer
- PostgreSQL 15 or newer
- Node.js 20 or newer
- npm

## Backend setup

```powershell
cd backend
Copy-Item .env.example .env
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
python -m pip install -r requirements-dev.txt
alembic upgrade head
uvicorn --app-dir src app.main:app --reload
```

Update `backend/.env` with a PostgreSQL URL and a randomly generated JWT secret
of at least 32 characters. Do not commit secrets. `requirements.txt` contains
runtime dependencies; `requirements-dev.txt` adds test, coverage, and Ruff tools.

The API is available at `http://localhost:8000`. The interactive documentation is
available at `http://localhost:8000/docs`, and the health endpoint is
`http://localhost:8000/health`.

## Configuration

| Variable | Application | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Backend | Required unique secret of at least 32 characters; no fallback is used |
| `JWT_ALGORITHM` | Backend | JWT signing algorithm (default: `HS256`) |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | Access-token lifetime in minutes (default: `30`) |
| `CORS_ORIGINS` | Backend | JSON array of allowed browser origins |
| `ADMIN_BOOTSTRAP_EMAIL` | Backend CLI | Email for explicitly bootstrapping the first admin |
| `ADMIN_BOOTSTRAP_PASSWORD` | Backend CLI | Password for the initial admin; remove after bootstrap |
| `VITE_API_BASE_URL` | Frontend | FastAPI origin (default: `http://localhost:8000`) |

## Frontend setup

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Set `VITE_API_BASE_URL` in `frontend/.env` to the FastAPI server URL. The default
development URL is `http://localhost:5173`.

## End-to-End Testing

Playwright tests use a dedicated PostgreSQL database named
`event_ticket_booking_e2e`; they do not use the development or production database.

Start the backend and frontend against that dedicated database, then run:

```powershell
cd frontend
npm run test:e2e
npm run test:e2e:headed
npm run test:e2e:report
```

Reset and seed the E2E database:

```powershell
cd backend
$env:PYTHONPATH = "src"
.\\.venv\\Scripts\\python.exe ..\\e2e\\seed-db.py
```

Check database invariants after each suite:

```powershell
.\\.venv\\Scripts\\python.exe ..\\e2e\\db-consistency.py
```

## Database setup

For local development, create a non-superuser role and database (using a
PostgreSQL administrator account):

```sql
CREATE ROLE event_ticket_booking_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE event_ticket_booking OWNER event_ticket_booking_app;
```

Set the role password interactively with `\password event_ticket_booking_app`
in `psql`; do not put a real password in shell history or source control. This
database-owner setup is for local development. In production, use separate
schema-owner/migration and least-privilege runtime roles as described below.

Set `DATABASE_URL` in `backend/.env` using this format:

```text
postgresql+psycopg://USER:PASSWORD@127.0.0.1:5432/event_ticket_booking
```

Apply migrations from the backend directory:

```powershell
alembic upgrade head
```

For the first administrator, set `ADMIN_BOOTSTRAP_EMAIL` and
`ADMIN_BOOTSTRAP_PASSWORD` in `backend/.env`, then run this explicit one-time
command from `backend/`:

```powershell
$env:PYTHONPATH = "src"
python -m app.cli bootstrap-admin
```

The command creates a new administrator, does not promote an existing regular
user, and does not change credentials when that administrator already exists.
Remove `ADMIN_BOOTSTRAP_PASSWORD` from the environment after successful setup.

## Production security checklist

- Replace the development CORS origins with the exact HTTPS frontend origins.
- Set `VITE_API_BASE_URL` to the HTTPS API origin before building the frontend;
  the value is embedded at build time.
- Terminate HTTPS at a trusted ingress and configure HSTS, CSP, and other
  security headers there. The current frontend loads fonts from
  `fonts.googleapis.com` / `fonts.gstatic.com` and event images from
  `lh3.googleusercontent.com`; account for these sources in the CSP.
- Use PostgreSQL TLS with certificate verification (for example,
  `sslmode=verify-full` and a trusted CA). Use a non-superuser runtime role with
  only the application's required data permissions; use separate owner/migration
  credentials for schema changes.
- Rate-limit login and registration at a trusted edge. The application does not
  currently implement request throttling.
- Bearer tokens are currently stored in browser `localStorage`; prevent XSS
  and consider a future short-lived, revocable session design. A cookie-based
  design also needs CSRF protection.

## Tests, lint, and build

Backend:

```powershell
cd backend
.\\.venv\\Scripts\\python.exe -m pytest -q
.\\.venv\\Scripts\\python.exe -m pytest --cov=app --cov-report=term-missing
.\\.venv\\Scripts\\ruff.exe check src tests alembic
.\\.venv\\Scripts\\ruff.exe format --check src alembic/env.py
```

Backend tests use an isolated in-memory SQLite database by default and do not
read `backend/.env` for their test connection. To run database tests against
PostgreSQL, set `TEST_DATABASE_URL` to a dedicated disposable test database;
the test setup rejects a URL identical to `DATABASE_URL`.
The PostgreSQL booking-race tests additionally require that database to be
empty; they create and remove only the application's test tables. Run them with
`python -m pytest -m postgres -q`.

Frontend:

```powershell
cd frontend
npm test
npm run test:coverage
npm run lint
npm run build
```

## API reference

All application endpoints use the `/api` prefix. Unless marked public, endpoints
require a Bearer access token. Admin endpoints additionally require the `ADMIN`
role.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a user |
| `POST` | `/api/auth/login` | Public | Obtain a JWT access token |
| `GET` | `/api/auth/me` | User | Get the current user |
| `GET` | `/api/auth/admin` | Admin | Verify administrator access |
| `GET` | `/api/events` | User | List upcoming events |
| `GET` | `/api/events/{event_id}` | User | Get event details and saved metadata |
| `GET` | `/api/events/search` | User | Search upcoming events; text filters are limited to 200 characters |
| `GET` | `/api/admin/events` | Admin | List all events, including past events |
| `GET` | `/api/admin/dashboard` | Admin | Read operational event and booking counts |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/{event_id}` | Admin | Update an event |
| `DELETE` | `/api/events/{event_id}` | Admin | Delete an event without bookings |
| `POST` | `/api/events/{event_id}/add-seats` | Admin | Increase event capacity |
| `POST` | `/api/events/{event_id}/book` | User | Book tickets; optional `Idempotency-Key` makes client retries safe |
| `GET` | `/api/bookings/me` | User | List the current user's bookings |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking owner | Cancel a booking |
| `GET` | `/api/bookings/admin` | Admin | View paginated booking records and summary |

The unauthenticated health check is `GET /health`.

When a booking request includes an `Idempotency-Key`, a replay with the same
user, event, and ticket quantity returns the original booking with HTTP `200`.
Reusing that key for a different booking payload returns HTTP `409`. Requests
without the header retain the existing booking behavior.

## Project structure

```text
backend/
  alembic/                 Database migrations
  src/app/
    api/                    FastAPI route handlers
    config/                 Settings and database connection
    db/                     SQLAlchemy models
    middlewares/            Authentication and role guards
    repositories/           Database access
    schemas/                Pydantic request and response models
    services/               Business rules
    utils/                  Security helpers
  tests/                    Backend pytest suite
  requirements-dev.txt      Development dependencies and Ruff
frontend/
  src/
    api/                    API client
    components/             Shared UI
    context/                Authentication state
    pages/                  Route-level screens by feature
    routes/                 Route table and access guards
    utils/                  Presentation helpers and tests
  public/                    Static assets
docs/                        Assessment and review documentation
prompts/                     Preserved AI conversation history
```

## Design decisions

- Pydantic schemas validate API request data at the HTTP boundary.
- Route handlers coordinate HTTP input/output; services hold business rules and
  repositories contain database queries.
- Booking and cancellation use SQLAlchemy transactions and PostgreSQL row locks
  to coordinate seat updates. The dedicated PostgreSQL concurrency tests are
  recorded as passing in `docs/TEST_REPORT.md`; the default backend test run
  skips them unless `TEST_DATABASE_URL` points to a disposable PostgreSQL
  database.
- Booking records preserve the ticket price at the time of purchase.
- JWT authentication and role checks protect user and administrator routes.

## My AI Usage

AI-assisted development was performed with GitHub Copilot and Copilot CLI tools in
Visual Studio Code.

- AI tools were used to help scaffold backend and frontend structure, implement
  FastAPI routes and SQLAlchemy models, design React screens and API integration,
  generate validation and test cases, and prepare documentation.
- Generated code was inspected and adapted by the developer before integration.
  Database constraints, authentication behavior, booking and cancellation logic,
  API response shapes, and frontend state handling were checked against the
  project requirements.
- AI-generated changes were validated with the backend pytest suite, frontend
  production build, and frontend ESLint checks.
- GitHub Copilot and Copilot CLI were also used to design and run Playwright
  end-to-end tests, diagnose browser failures, identify CORS and logout defects,
  implement minimal fixes, and prepare `E2E_ISSUES.md` and
  `E2E_TEST_REPORT.md`.
- No credentials, environment secrets, or personal information were copied into
  source files or AI conversation exports. Secret values must be supplied through
  local environment files.

## Screenshots

Application screenshots are stored in [screenshots/](screenshots/) and
[docs/screenshots/](docs/screenshots/):

- [Login page — desktop](docs/screenshots/login-desktop.png)
- [Login page — mobile](docs/screenshots/login-mobile.png)
- [Registration page](screenshots/register-desktop.png)
