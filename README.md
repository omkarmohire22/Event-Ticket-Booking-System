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

These captures show the login, registration, and signed-out events views. They
do not represent authenticated booking or administrator workflows.

<p align="center">
  <img src="docs/screenshots/login-mobile.png" alt="Login on mobile" width="220">
  <img src="docs/screenshots/register-mobile.png" alt="Registration on mobile" width="220">
  <img src="docs/screenshots/events-guest-mobile.png" alt="Events page on mobile" width="220">
</p>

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
- PostgreSQL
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

- `DATABASE_URL` to your PostgreSQL database URL using the `postgresql+psycopg://` driver.
- `JWT_SECRET_KEY` to a unique random value of at least 32 characters.

Never commit `.env` files or real credentials. Apply migrations and start the API:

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
npm ci
npm run dev
```

The frontend is served at `http://localhost:5173`. The API client defaults to
`http://localhost:8000`; set `VITE_API_BASE_URL` in `frontend/.env` only when
using a different API origin.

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
and **Neon PostgreSQL**. Set `VITE_API_BASE_URL` to the backend origin in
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

Latest recorded verification: backend **81 passed, 4 PostgreSQL-only tests
skipped**; frontend **78 passed across 11 files**; Ruff lint and formatting,
ESLint, and the production build passed. The previous 16-test Playwright run is
historical and was not rerun in that verification. See the detailed reports
under [Assessment resources](#assessment-resources).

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

## AI usage and conversation records

AI tools assisted with requirements clarification, design discussions,
implementation, debugging, test planning, code review, and documentation.
Their suggestions were treated as drafts and checked against the source,
API behavior, and test results. The developer made the final decisions and is
responsible for the submitted code.

| Tool | How it was used | Project record location |
|---|---|---|
| GitHub Copilot in VS Code | Inline coding assistance, implementation, and debugging | `prompts/Copilot Agent/` and `prompts/copilot-session-*.jsonl` |
| Copilot CLI | Command-line development support and phase notes | `prompts/copilot/` |
| ChatGPT | Requirements, technical discussions, debugging, and documentation | `prompts/chatgpt/` |
| Claude | Project planning, testing/E2E discussions, and review notes | `prompts/claude/` |

These paths are relative to the repository root. The folders contain a mix of
exports, prompt records, and phase notes; they should not all be interpreted as
complete verbatim transcripts. The available files do not establish that
every session or exchange is preserved.

Some of the organized history folders are present only in the local working
tree and have not been pushed to GitHub because they require sensitive-data
review. Before publishing any history, remove credentials, access tokens,
connection strings, and private personal information. Only files committed to
the repository are available to GitHub readers.
