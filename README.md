# TDD Kata – Event Ticket Booking System

An event discovery and ticket booking application developed for the **Incubyte
Software Craftsperson Internship Assessment 2026**. Users can register, find
upcoming events, book tickets, review their booking history, and cancel eligible
bookings. Administrators can manage event inventory and inspect booking
operations.

The application is a React and TypeScript single-page frontend backed by a
FastAPI REST API, SQLAlchemy, and PostgreSQL.

## Problem Statement

Event ticket inventory must remain accurate as users book and cancel tickets.
This application provides event discovery and administration while enforcing
authentication, booking limits, ownership, cancellation rules, and database
consistency in the backend.

## Project Screenshots

The authentication screenshots show the login and registration forms. The
event-page captures below show the signed-out state only; authenticated event,
booking, cancellation, and admin workflow screenshots are still outstanding.

### Login — desktop

![Event Ticket Booking System login page on desktop](docs/screenshots/login-desktop.png)

### Login — mobile

![Event Ticket Booking System login page on mobile](docs/screenshots/login-mobile.png)

### Registration — desktop

![Event Ticket Booking System registration page](screenshots/register-desktop.png)

### Registration — mobile

![Registration page on mobile](docs/screenshots/register-mobile.png)

### Events page — signed-out state

![Events page on desktop while signed out](screenshots/events-guest-desktop.png)

![Events page on mobile while signed out](screenshots/events-guest-mobile.png)

## Key Features

### Authentication and authorization

- User registration and login with password hashing and JWT access tokens.
- Authenticated user routes and backend-enforced administrator authorization.
- USER password recovery with a short-lived email verification code, expiry,
  resend cooldown, and attempt limits.
- A guarded, idempotent CLI command for bootstrapping the first administrator.

### Event discovery and management

- Browse upcoming events; search and filter by name, venue, category, date, and
  ticket price.
- View event details, organizer information, and policies.
- Administrators can create, edit, and delete events, add seats, and view
  historical as well as upcoming event inventory.

### Ticket booking

- Select a ticket quantity and see the total before confirming a booking.
- Validate ticket quantities and current seat availability on the server.
- Keep a price snapshot on each booking.
- Support optional idempotency keys so safe retries do not create duplicate
  bookings.
- View booking history and cancel eligible bookings; a successful cancellation
  restores seats.
- Search and filter booking history and view printable booking confirmations.

### User experience

- Responsive React interface, accessible dialogs, reduced-motion support, and
  fallback event artwork.
- Loading, empty, and error states for key application views.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, React Router |
| Build and styling | Vite, Tailwind CSS, CSS |
| Backend | Python, FastAPI, Pydantic |
| ORM and database | SQLAlchemy, PostgreSQL, psycopg |
| Migrations | Alembic |
| Authentication | JWT (PyJWT), password hashing with Argon2 |
| Backend tests and quality | Pytest, Ruff |
| Frontend tests and quality | Vitest, React Testing Library, ESLint |
| Browser test tooling | Playwright configuration and E2E test suite |
| Version control | Git and GitHub |

## Application Architecture

```mermaid
flowchart LR
    Browser["React + TypeScript frontend"]
    API["FastAPI routes"]
    Service["Service layer"]
    Repository["SQLAlchemy repositories"]
    Database[("PostgreSQL")]

    Browser -->|"REST / JSON; Bearer JWT for protected routes"| API
    API --> Service
    Service --> Repository
    Repository --> Database
```

Routes handle HTTP requests and responses, services enforce business rules,
and repositories perform database operations. JWT authentication protects
user-specific and administrator operations; authorization is enforced by the
backend, not only by frontend route guards.

## Project Structure

```text
backend/
  alembic/versions/       Database migrations
  src/app/
    api/routes/           FastAPI route handlers
    config/               Settings and database connection
    db/                   SQLAlchemy models and metadata
    middlewares/          Authentication and role checks
    repositories/         Database queries
    schemas/              Pydantic request/response models
    services/             Authentication, event, and booking rules
    utils/                Security helpers
  tests/                  Pytest suite
  requirements.txt        Runtime dependencies
  requirements-dev.txt    Runtime and development/test dependencies

e2e/                      Playwright E2E tests and database helpers
frontend/
  public/                 Static assets
  src/
    api/                  Frontend API client
    components/           Shared UI components
    context/              Authentication and toast contexts
    hooks/                Reusable UI hooks
    pages/                Auth, event, booking, and admin screens
    routes/               Route table and access guards
    utils/                Presentation helpers
docs/                     Assessment, database, completion, and test documentation
prompts/                  Preserved AI prompt/history material
screenshots/              Additional application screenshots
README.md
```

## Database Design

The main relational tables are:

| Table | Important fields |
|---|---|
| `users` | `id`, `name`, unique `email`, `password_hash`, `role`, timestamps |
| `password_reset_codes` | One code record per user; HMAC-hashed email code, attempt count, expiry, usage timestamp |
| `events` | `id`, unique `event_code`, name, venue, category, date/time, price, total and available seats, event detail metadata |
| `bookings` | `id`, `user_id`, `event_id`, ticket quantity, price snapshot, total price, status, timestamps, optional idempotency key |

One user can have multiple bookings, and one event can have multiple bookings.
Each booking belongs to one user and one event. Foreign keys prevent deleting
users or events while referenced bookings exist. Database constraints protect
seat counts, ticket quantities, roles, booking statuses, and nonnegative reset
attempt counts. Reset-code rows are deleted with their user. Booking records
remain available after cancellation for user history and auditability.

See [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) for the ER diagram and
additional details.

## API Documentation

All application endpoints use the `/api` prefix. FastAPI's interactive
documentation is available at `http://localhost:8000/docs` when the backend is
running.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a regular user |
| `POST` | `/api/auth/login` | Public | Authenticate and obtain a JWT |
| `POST` | `/api/auth/forgot-password` | Public | Email a short-lived reset verification code to eligible USER accounts |
| `POST` | `/api/auth/reset-password` | Public; email code | Reset a USER password using the verified email code |
| `GET` | `/api/auth/me` | User | Get the authenticated user |
| `GET` | `/api/auth/admin` | Admin | Verify administrator access |
| `POST` | `/api/auth/logout` | User | Acknowledge client logout; the browser clears its local session |
| `GET` | `/api/events` | Public | Paginated upcoming events |
| `GET` | `/api/events/search` | Public | Search/filter upcoming events |
| `GET` | `/api/events/{event_id}` | Public | Read event details |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/{event_id}` | Admin | Update an event |
| `DELETE` | `/api/events/{event_id}` | Admin | Delete an event with no bookings |
| `POST` | `/api/events/{event_id}/add-seats` | Admin | Increase event capacity |
| `POST` | `/api/events/{event_id}/book` | User | Book tickets |
| `GET` | `/api/bookings/me` | User | List the current user's bookings |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking owner | Cancel an eligible booking |
| `GET` | `/api/bookings/admin` | Admin | View filtered booking operations and summary |
| `GET` | `/api/admin/events` | Admin | List all events, including past events |
| `GET` | `/api/admin/dashboard` | Admin | Read event and booking metrics |
| `GET` | `/health` | Public | Check API health |

Protected endpoints require `Authorization: Bearer <token>`. Administrator
endpoints additionally require the `ADMIN` role. Event list, search, and detail
routes are public.

## Business Rules

1. Event codes and user email addresses are unique.
2. Ticket quantity must be a whole number greater than zero.
3. A booking cannot exceed the event's available seat count.
4. Events that have already started cannot be booked.
5. Booking totals use the ticket price saved at booking time.
6. Cancellation is limited to the booking owner and is allowed only before the
   event starts.
7. A cancelled booking cannot be cancelled again.
8. Cancellation and seat restoration are performed together; booking history
   is retained.
9. An optional `Idempotency-Key` makes booking retries safe for the same user,
   event, and ticket quantity. Reusing the key with a different payload returns
   HTTP `409`.
10. Event deletion is rejected when bookings reference that event.

## Installation and Setup

### Prerequisites

- Python 3.11 or newer.
- PostgreSQL 15 or newer.
- Node.js 20 or newer and npm.
- Git.

The verification environment used Python 3.13.14, Node.js 22.17.1, and npm
10.9.2. The latest backend test run used isolated SQLite; a separate read-only
Alembic revision check connected to the configured PostgreSQL database without
applying migrations or changing data.

### 1. Clone the repository

```powershell
git clone https://github.com/omkarmohire22/Event-Ticket-Booking-System.git
Set-Location Event-Ticket-Booking-System
```

### 2. Create a local PostgreSQL database

Using a PostgreSQL administrator account, create a local application role and
database:

```sql
CREATE ROLE event_ticket_booking_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE event_ticket_booking OWNER event_ticket_booking_app;
```

Set the role password interactively in `psql` with
`\password event_ticket_booking_app`; do not put a real password in shell
history or source control. For production, use separate schema-owner/migration
and least-privilege runtime roles.

### 3. Configure and install the backend

In PowerShell:

```powershell
Set-Location backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
```

Edit `backend/.env` and set `DATABASE_URL` to your PostgreSQL connection and
`JWT_SECRET_KEY` to a unique random secret of at least 32 characters. Do not
commit `.env`. The backend test suite uses isolated SQLite by default and does
not use this application database.

To enable password recovery, also configure `SMTP_HOST`, `SMTP_PORT`,
`SMTP_FROM_EMAIL`, and (when required by the SMTP server) `SMTP_USERNAME` and
`SMTP_PASSWORD`. Reset codes are sent only to eligible USER accounts.

### 4. Apply migrations

From `backend/` with the virtual environment active:

```powershell
alembic upgrade head
```

### 5. (Optional) Bootstrap the first administrator

Set `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` in `backend/.env`,
then run:

```powershell
$env:PYTHONPATH = "src"
python -m app.cli bootstrap-admin
```

The command creates a new administrator; it does not promote or overwrite an
existing account. Remove `ADMIN_BOOTSTRAP_PASSWORD` after successful setup.

### 6. Install the frontend

Open another PowerShell terminal:

```powershell
Set-Location frontend
npm ci
```

The API client defaults to `http://localhost:8000`; no frontend environment
file is needed for the default setup. If your backend uses a different origin,
create `frontend/.env` with:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

Replace the value with your backend origin when it differs from the default.

## Environment Variables

Use [backend/.env.example](backend/.env.example) as the backend template.
Replace placeholders only in ignored local `.env` files; never commit secrets.

| Variable | Application | Purpose | Required |
|---|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL connection string | Yes |
| `JWT_SECRET_KEY` | Backend | Unique secret of at least 32 characters | Yes |
| `JWT_ALGORITHM` | Backend | JWT signing algorithm (`HS256`) | No; defaults to `HS256` |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | Access-token lifetime | No; defaults to 30 minutes |
| `CORS_ORIGINS` | Backend | JSON array of allowed browser origins | No; local origins are configured |
| `SMTP_HOST` | Backend | SMTP server for password-reset messages | Only for password recovery |
| `SMTP_PORT` | Backend | SMTP server port | No; defaults to `587` |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | Backend | SMTP authentication credentials, if required by the provider | Conditional; configure locally |
| `SMTP_FROM_EMAIL` | Backend | Sender address for password-reset messages | Only for password recovery |
| `SMTP_USE_TLS` | Backend | Require TLS for SMTP delivery | No; defaults to `true` |
| `PASSWORD_RESET_CODE_EXPIRE_MINUTES` | Backend | Reset-code lifetime | No; defaults to 10 minutes |
| `PASSWORD_RESET_RESEND_COOLDOWN_SECONDS` | Backend | Minimum delay between reset-code requests | No; defaults to 60 seconds |
| `PASSWORD_RESET_MAX_ATTEMPTS` | Backend | Invalid code attempts allowed | No; defaults to 5 |
| `ADMIN_BOOTSTRAP_EMAIL` | Backend CLI | Email for first-admin bootstrap | Only for the bootstrap command |
| `ADMIN_BOOTSTRAP_PASSWORD` | Backend CLI | Initial admin password | Only for the bootstrap command; remove after use |
| `TEST_DATABASE_URL` | Backend tests | Dedicated disposable PostgreSQL test database | Only for PostgreSQL tests |
| `VITE_API_BASE_URL` | Frontend | Backend origin | No; defaults to `http://localhost:8000` |

## Running the Application

Start the backend from `backend/` with its virtual environment active:

```powershell
uvicorn --app-dir src app.main:app --reload
```

Start the frontend from `frontend/` in a second terminal:

```powershell
npm run dev
```

The frontend is served at `http://localhost:5173`, the API at
`http://localhost:8000`, and Swagger UI at `http://localhost:8000/docs`.
The health endpoint is `http://localhost:8000/health`.

## Testing and Test Report

### Backend

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\ruff.exe check src tests alembic
.\.venv\Scripts\ruff.exe format --check src alembic\env.py
```

The default test configuration uses isolated in-memory SQLite. PostgreSQL
concurrency tests require `TEST_DATABASE_URL` to point to a dedicated empty
disposable database that is not the application database:

```powershell
.\.venv\Scripts\python.exe -m pytest -m postgres -q
```

### Frontend

From `frontend/`:

```powershell
npm test
npm run lint
npm run build
```

### Verification run for this README update

Run on **2026-12-13** using the current worktree:

| Check | Result |
|---|---|
| Backend pytest (SQLite) | 81 passed; 4 PostgreSQL-only tests skipped |
| Backend statement coverage | 91% (965/1,058 statements) |
| Frontend Vitest | 78 passed across 11 test files |
| Frontend coverage | Not measured in this run; a previous 71-test run reported 86.33% |
| Backend Ruff lint | Passed |
| Backend Ruff format check | Not clean: 2 service files would be reformatted; application code was not changed during this documentation task |
| Frontend ESLint | Passed |
| Frontend production build (TypeScript and Vite) | Passed |
| Alembic revision graph | One head (`c4f18a7d2e90`); migrations were not applied to a database |
| PostgreSQL concurrency tests | Skipped in this run because `TEST_DATABASE_URL` was not supplied |
| PostgreSQL migration application | Not run against a database in this verification |

The project also includes a Playwright suite under `e2e/`. It uses a dedicated
`event_ticket_booking_e2e` database; its seed helper clears and recreates test
data, so never point it at a development or production database. Start the
backend against that dedicated database, then from `frontend/` run
`npm run test:e2e`. A previous report records 16 passing Chromium tests; the
suite was not rerun for this verification. See
[docs/E2E_TEST_REPORT.md](docs/E2E_TEST_REPORT.md) for the recorded run.

The latest frontend verification used the existing local dependencies; a clean
`npm ci` install has not yet been confirmed in this environment.

See [docs/BACKEND_TEST_REPORT.md](docs/BACKEND_TEST_REPORT.md) for previously
recorded backend, integration, coverage, and dependency-audit results. Those
historical results are distinct from the current verification table above.

## Known Limitations

- The default SQLite run skips four PostgreSQL-specific tests. A previous
  report records those tests passing against a disposable database; they were
  not rerun with the current worktree.
- The recorded 16-test Playwright suite was not rerun during the latest
  verification.
- Available screenshots cover authentication and the signed-out events page,
  not authenticated booking or admin workflows.
- The `prompts/` directory contains a Copilot JSONL export and files in
  `Copilot Agent/`, `chatgpt/`, and `claude/` in the current worktree. Some of
  these files are untracked and are not included in this documentation change;
  completeness and export fidelity for every AI session cannot be established.
- Password recovery depends on SMTP configuration and was not verified
  against a live mail provider.
- Assessment receipt date, public repository visibility, and strict
  RED-GREEN-REFACTOR chronology have not been independently verified.

## Assessment Documents

- [Official requirement matrix](docs/FINAL_ASSESSMENT_REQUIREMENT_MATRIX.md)
- [Final project completion report](docs/FINAL_PROJECT_COMPLETION_REPORT.md)
- [Backend and integration test report](docs/BACKEND_TEST_REPORT.md)
- [End-to-end test report](docs/E2E_TEST_REPORT.md)
- [Backend functionality and security audit](docs/BACKEND_FUNCTIONALITY_AUDIT.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [Official assessment PDF](docs/Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)

## TDD Approach

The intended workflow is **Red → Green → Refactor**:

1. Add a focused test for a behavior or edge case.
2. Confirm the test fails for the expected reason.
3. Implement the smallest change that makes it pass.
4. Refactor while keeping the relevant test suite green.

The suites cover booking quantity and seat validation, price snapshots,
idempotency, owner-only cancellation, duplicate cancellation, seat restoration,
event management, authentication, and authorization. The Git history contains
descriptive test and feature commits, but it does not independently prove a
strict test-first sequence for every feature; no historical sequence has been
reconstructed or claimed.

## Git and Version Control

The repository uses descriptive Conventional Commit subjects such as `feat:`,
`fix:`, `test:`, `docs:`, `refactor:`, and `chore:`. Keep changes reviewable;
existing history is not rewritten. AI-assisted commits include a co-author
trailer where appropriate.

## My AI Usage

Project records reference **GitHub Copilot in Visual Studio Code**, **Copilot
CLI**, **ChatGPT**, and **Claude**. Available files are grouped under Copilot
Agent, ChatGPT, and Claude; these records do not establish that every tool
contributed to every source change or that every session is preserved.

AI assistance supported requirements exploration, architecture and
implementation discussions, coding, debugging, test planning/review, and
documentation. The available records include ChatGPT prompt material and
Claude project, testing/E2E, and review/cleanup discussions. Suggestions were
checked against source, API contracts, and automated test results before being
retained. For example, the event-image inconsistency was traced to different
selection rules in the list and details views, then corrected with one shared
selector and regression tests. The developer remains responsible for
decisions, integration, and the final implementation.

Verification included automated tests, lint, a formatting check (which
identified two service files requiring formatting), a production build, and
read-only database checks. AI accelerated iteration and helped consider edge
cases, but suggestions could be incomplete or incorrect and required
independent review. This workflow reinforced that implementation claims need
evidence from tests and runtime behavior, not just generated code. Secrets
belong in local environment configuration, not prompts or source files.

## AI Conversation History

The tracked `prompts/` history includes a Copilot JSONL export and supplemental
prompt records. Additional conversation files are present in the current
worktree under `Copilot Agent/`, `chatgpt/`, and `claude/`; some are untracked
and will not appear on GitHub unless reviewed and committed separately.

**Completeness limitation:** the available files do not establish that every
original session is present or that every export is exact. Do not treat
prompt-only records as complete conversations. Review additional exports for
sensitive information before including them; do not reconstruct or fabricate
missing history.

## Live Deployment

The application is **not currently deployed as a live service**. The GitHub
repository contains the source code; it is not a hosted frontend/API/database
deployment. No public application, API, Swagger, or demo-account URL is
available. Local Swagger UI is at `http://localhost:8000/docs` when running.

## Future Improvements and Submission Gaps

- Rerun the browser E2E suite against a dedicated PostgreSQL database after
  verifying and applying the current migrations in that isolated environment.
- Capture genuine event discovery, event detail/booking, booking history, and
  admin screenshots at desktop and mobile sizes.
- Add the missing original AI conversation exports and verify their
  completeness.
- Improve production hardening with trusted-edge login/registration rate
  limiting and continued review of browser token storage and XSS protections.
- Consider optional payment, booking confirmation email, and QR check-in
  integrations.

These are not represented as completed functionality or completed verification.
