# Event Ticket Booking System

An event discovery, ticket booking, and administration application built with FastAPI,
SQLAlchemy, PostgreSQL, React, TypeScript, Vite, and Tailwind CSS.

## Features

- User registration and login with JWT authentication
- Role-based access for regular users and administrators
- Event creation, editing, deletion, search, filtering, and seat management
- Atomic ticket booking and seat restoration on cancellation
- Personal booking history and administrator booking records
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
python -m pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Update `backend/.env` with a real PostgreSQL URL and JWT secret. Do not commit secrets.

The API is available at `http://localhost:8000`. The interactive documentation is
available at `http://localhost:8000/docs`, and the health endpoint is
`http://localhost:8000/health`.

## Frontend setup

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in `frontend/.env` to the FastAPI server URL. The default
development URL is `http://localhost:5173`.

## Database setup

Create a PostgreSQL database, for example:

```sql
CREATE DATABASE event_ticket_booking;
```

Set `DATABASE_URL` in `backend/.env` using this format:

```text
postgresql+psycopg://USER:PASSWORD@127.0.0.1:5432/event_ticket_booking
```

Apply migrations from the backend directory:

```powershell
alembic upgrade head
```

## Test commands

Backend:

```powershell
cd backend
.\\.venv\\Scripts\\python.exe -m pytest -q
```

Frontend build:

```powershell
cd frontend
npm run build
npm run lint
```

## API overview

Authentication:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

Events:

- `GET /api/events`
- `GET /api/events/search`
- `POST /api/events`
- `PUT /api/events/{event_id}`
- `DELETE /api/events/{event_id}`
- `POST /api/events/{event_id}/add-seats`
- `POST /api/events/{event_id}/book`

Bookings:

- `GET /api/bookings/me`
- `POST /api/bookings/{booking_id}/cancel`
- `GET /api/bookings/admin`

## Project structure

```text
backend/
  alembic/       Database migrations
  app/api/       FastAPI route handlers
  app/core/      Configuration and authentication dependencies
  app/db/        SQLAlchemy models and database session
  app/schemas/   Pydantic request and response models
  app/services/  Business logic
  tests/         Backend pytest suite
frontend/
  src/           React application
  public/        Static assets
docs/            Database documentation
```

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
- No credentials, environment secrets, or personal information were copied into
  source files or AI conversation exports. Secret values must be supplied through
  local environment files.

## Screenshots

Application screenshots are stored in [screenshots/](screenshots/):

- [Login page](screenshots/login-desktop.png)
- [Registration page](screenshots/register-desktop.png)
