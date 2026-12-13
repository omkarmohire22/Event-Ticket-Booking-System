# Event Ticket Booking System

A TDD kata for the **Incubyte Software Craftsperson Internship Assessment 2026**.
TicketNest lets users discover events, book tickets, and manage their bookings.
Administrators manage event inventory and booking operations.

The frontend is a React and TypeScript single-page application. The backend is
a FastAPI REST API backed by PostgreSQL through SQLAlchemy and Alembic.

## Features

- Register and log in with hashed passwords and JWT authentication.
- Browse, search, and filter upcoming events; view event details and availability.
- Book tickets with quantity, availability, and price validation.
- View booking history and cancel eligible bookings; cancellation restores seats.
- Administrators can create, edit, and delete events, add seats, and review bookings.
- Recover USER accounts with expiring email verification codes when SMTP is configured.
- Responsive layouts, accessible dialogs, and clear loading, empty, and error states.

## Screenshots

These genuine captures show login, registration, and event discovery on
desktop and mobile. The authenticated captures also show booking, the
cancellation prompt, booking history, and a printable confirmation. No
administrator workflow is shown; screenshots are visual evidence, not a
substitute for the test results below.

<p align="center">
  <img src="docs/screenshots/login-desktop.png" alt="Login on desktop" width="360">
  <img src="docs/screenshots/login-mobile.png" alt="Login on mobile" width="180">
  <img src="docs/screenshots/register-desktop.png" alt="Registration on desktop" width="360">
  <img src="docs/screenshots/register-mobile.png" alt="Registration on mobile" width="180">
  <img src="docs/screenshots/events-guest-desktop.png" alt="Signed-out events page on desktop" width="360">
  <img src="docs/screenshots/events-guest-mobile.png" alt="Signed-out events page on mobile" width="180">
</p>

<details>
  <summary>Authenticated booking and history screenshots</summary>
  <p align="center">
    <img src="docs/screenshots/Login%20page%20.png" alt="Login page" width="360">
    <img src="docs/screenshots/User%20dashboard%20.png" alt="Signed-in event discovery" width="360">
    <img src="docs/screenshots/Confirmbooking%20.png" alt="Booking quantity confirmation dialog" width="360">
    <img src="docs/screenshots/Booking%20confirmed%20.png" alt="Booking confirmation" width="360">
    <img src="docs/screenshots/Cancel%20bookings%20.png" alt="Booking cancellation confirmation dialog" width="360">
    <img src="docs/screenshots/user%20my%20bookings%20.png" alt="My Bookings page" width="360">
    <img src="docs/screenshots/Pdf%20print.png" alt="Printable booking confirmation" width="240">
  </p>
</details>

## Technology

| Area | Tools |
|---|---|
| Frontend | React 19, TypeScript, React Router, Vite |
| Backend | Python, FastAPI, Pydantic |
| Persistence | PostgreSQL, SQLAlchemy, psycopg, Alembic |
| Authentication | JWT (PyJWT), Argon2 password hashing |
| Quality | Pytest, Ruff, Vitest, React Testing Library, ESLint, Playwright |

## Run locally

### Prerequisites

- Python 3.13
- PostgreSQL with a local database and a role that can connect to it
- Node.js 22 and npm

### Backend

In PowerShell, from the repository root:

```powershell
Set-Location backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
```

Edit `backend/.env` and set:

- `DATABASE_URL` to your local PostgreSQL URL using the `postgresql+psycopg://`
  driver, for example
  `postgresql+psycopg://event_ticket_booking_app:<password>@127.0.0.1:5432/event_ticket_booking`.
- `JWT_SECRET_KEY` to a unique random value of at least 32 characters.

For a new local database, connect to PostgreSQL as an administrator and create
the role and database (change the placeholder password):

```sql
CREATE ROLE event_ticket_booking_app LOGIN PASSWORD 'replace-with-a-url-safe-password';
CREATE DATABASE event_ticket_booking OWNER event_ticket_booking_app;
```

Never commit `.env` files or real credentials. Apply migrations and start the
API:

```powershell
$env:PYTHONPATH = "src"
python -m alembic upgrade head
uvicorn --app-dir src app.main:app --reload
```

The API is available at `http://localhost:8000`; interactive documentation is
at `http://localhost:8000/docs`, and the health endpoint is
`http://localhost:8000/health`.

### Frontend

In a second PowerShell terminal:

```powershell
Set-Location frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

The frontend is served at `http://localhost:5173`. The API client defaults to
`http://localhost:8000`; set `VITE_API_BASE_URL` in `frontend/.env` only when
using a different API origin. The template is
[frontend/.env.example](frontend/.env.example).

### Bootstrap the first administrator

Public registration creates a regular USER account. To create the first
administrator, set `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` in
`backend/.env`, then, from `backend/`, run:

```powershell
$env:PYTHONPATH = "src"
python -m app.cli bootstrap-admin
```

Use an unused email and a private password (8–128 characters, including an
uppercase letter, lowercase letter, digit, and special character). The command
does not promote or overwrite an existing account. Remove the bootstrap
password after successful setup.

## Configuration and deployment

Use [backend/.env.example](backend/.env.example) as the backend template.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `JWT_SECRET_KEY` | JWT signing secret; at least 32 characters |
| `CORS_ORIGINS` | JSON array of allowed frontend origins |
| `VITE_API_BASE_URL` | Backend origin compiled into the frontend |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM_EMAIL` | Email delivery for password recovery |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | SMTP authentication when required |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` | One-time first-admin setup |

The deployment configuration targets **Vercel** (frontend), **Render** (API),
and **Neon PostgreSQL**. The supplied
[live frontend](https://event-ticket-booking-system-orcin.vercel.app/events)
responded with HTTP 200 on 2026-12-13; this reachability check is not an
end-to-end workflow verification. Set `VITE_API_BASE_URL` to the backend origin in
Vercel and configure `CORS_ORIGINS` on the API with the exact deployed frontend
origin. Keep production secrets in the hosting provider's environment settings.
Apply Alembic migrations to the intended database before using database-backed
API routes.

## API overview

Application routes use the `/api` prefix. Public routes support registration,
login, and event discovery. Authenticated routes support profile access,
booking, history, and cancellation. Administrator routes manage events,
inventory, and booking operations. Protected routes require a bearer JWT, and
admin access is enforced by the backend.

See the interactive API documentation at `/docs` when the backend is running.

## Tests and verification

Run backend checks from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\ruff.exe check src tests alembic
.\.venv\Scripts\ruff.exe format --check src alembic\env.py
```

The default backend tests use isolated SQLite. PostgreSQL concurrency tests
require `TEST_DATABASE_URL` to target a dedicated, disposable database; never
use a development or production database for those tests.

Run frontend checks from `frontend/`:

```powershell
npm test
npm run lint
npm run build
```

Latest recorded verification (2026-12-13): backend **81 passed, 4 skipped**;
the skipped tests require PostgreSQL and `TEST_DATABASE_URL`. Frontend:
**78 passed across 11 files**. Ruff lint and formatting, ESLint, and the
TypeScript production build passed. The **16/16 Playwright result is
historical**, not rerun in this verification. Live SMTP delivery and
authenticated browser workflows were not verified in this run. See the
[database](docs/DATABASE_TEST_REPORT.md), [frontend](docs/FRONTEND_TEST_REPORT.md),
and [UI/UX](docs/UI_UX_TEST_REPORT.md) reports for details and scope limits.

## Assessment resources

- [Requirement matrix](docs/FINAL_ASSESSMENT_REQUIREMENT_MATRIX.md)
- [Completion report](docs/FINAL_PROJECT_COMPLETION_REPORT.md)
- [Backend functionality audit](docs/BACKEND_FUNCTIONALITY_AUDIT.md)
- [Frontend test report](docs/FRONTEND_TEST_REPORT.md)
- [Database test report](docs/DATABASE_TEST_REPORT.md)
- [Authentication test report](docs/AUTH_TEST_REPORT.md)
- [UI/UX test report](docs/UI_UX_TEST_REPORT.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [Incubyte assessment brief](docs/Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)

## TDD approach

The development approach is **Red → Green → Refactor**: add a focused test,
confirm the expected failure, implement the smallest change, and refactor while
keeping tests green. The test suites cover authentication, authorization,
event management, booking limits, idempotency, cancellation ownership, and
seat restoration.

## My AI Usage

| Tool | How it assisted |
|---|---|---|
| GitHub Copilot in VS Code | Inline coding assistance, implementation, and debugging |
| Copilot CLI | Command-line development support |
| ChatGPT | Requirements clarification, technical discussions, debugging, and documentation |
| Claude | Project planning, testing discussions, and review |

AI helped me iterate faster on debugging and organize requirements and
documentation. Its suggestions still needed verification against the code and
test results; I made the final decisions and remain responsible for the
implementation.

The `prompts/` directory in this working tree contains one Copilot JSONL
export, 10 Copilot Agent JSON files, and supplemental files in `copilot/`
(10 phase notes), `chatgpt/` (7 pasted-text files), and `claude/` (3 notes).
These records do not establish that every session is included or that every
file is a complete original export. The organized subdirectories are currently
local and untracked, so they are not part of the GitHub repository. Do not treat
them as complete AI history; include each original session export in the
submission without editing or summarizing it, subject only to the assessment's
permitted redactions.
