# Official Assessment Requirements Checklist

Primary source:
[Event Ticket Booking System Incubyte Assessment.pdf](Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)

Status meanings:

- `PASS`: The implementation is present and covered by repository evidence.
- `PARTIAL`: The requirement is partly implemented.
- `NOT VERIFIED`: Correctness has not been established yet.
- `NOT APPLICABLE`: The requirement does not apply.

## 1. Backend API

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| B1 | RESTful FastAPI backend | `backend/app/main.py`, `backend/app/api/router.py` | PASS |
| B2 | Persistent PostgreSQL database | `backend/alembic.ini`, `backend/app/db/session.py`, migration in `backend/alembic/versions/` | PASS |
| B3 | User registration and login | `backend/app/api/routes/auth.py`, `backend/app/services/auth_service.py` | PASS |
| B4 | JWT token authentication | `backend/app/core/security.py`, `backend/app/core/dependencies.py` | PASS |
| B5 | Protected event and booking endpoints | `backend/app/api/routes/events.py`, `backend/app/api/routes/bookings.py` | PASS |
| B6 | Admin-only event operations | `require_admin` dependency | PASS |
| B7 | Event search and combined filters | `GET /api/events/search` | PASS |
| B8 | Ticket booking with seat deduction | `POST /api/events/{event_id}/book` | PASS |
| B9 | Admin seat addition | `POST /api/events/{event_id}/add-seats` | PASS |
| B10 | User booking history | `GET /api/bookings/me` | PASS |
| B11 | Booking cancellation and seat restoration | `POST /api/bookings/{booking_id}/cancel` | PASS |

## 2. Event and Booking Business Rules

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| R1 | Unique event code | Unique database index and duplicate-code handling | PASS |
| R2 | Whole-number ticket count of at least one | Strict Pydantic integer validation | PASS |
| R3 | Tickets cannot exceed available seats | Booking service availability check | PASS |
| R4 | Past events cannot be booked | Event-start validation in booking service | PASS |
| R5 | Booking stores price snapshot, quantity, timestamp, and status | `Booking` model and booking service | PASS |
| R6 | Cancellation is owner-only and before event start | Ownership and event-start checks | PASS |
| R7 | Duplicate cancellation is rejected | Cancelled-status check | PASS |
| R8 | Cancellation restores seats | Cancellation service | PASS |

## 3. Frontend Application

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| F1 | React SPA with HTML, CSS, and Tailwind/Vite | `frontend/src/`, `frontend/package.json` | PASS |
| F2 | Registration and login | `frontend/src/App.tsx`, `frontend/src/api.ts` | PASS |
| F3 | Upcoming event dashboard | Event views in `frontend/src/App.tsx` | PASS |
| F4 | Event search and filtering | Event search API integration | PASS |
| F5 | Quantity selection and booking | Booking UI in `frontend/src/App.tsx` | PASS |
| F6 | Sold-out and started-event restrictions | Event UI status checks | NOT VERIFIED |
| F7 | My Bookings page and cancellation | Booking UI and API integration | PASS |
| F8 | Admin event and seat management UI | Admin routes in `frontend/src/App.tsx` | PASS |
| F9 | Responsive and visually complete interface | `frontend/src/styles.css` | NOT VERIFIED |

## 4. Process and Deliverables

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| P1 | TDD practices and meaningful tests | Backend pytest suite exists | NOT VERIFIED |
| P2 | Clean, maintainable implementation | Repository source structure | NOT VERIFIED |
| P3 | Frequent descriptive Git commits | Git history | PARTIAL |
| P4 | AI tool co-author trailers | Recent commits contain Copilot trailers | PASS |
| P5 | My AI Usage README section | Root `README.md` | PASS |
| P6 | AI chat histories in `prompts/` | `prompts/copilot-session-*.jsonl` | PASS |
| P7 | Screenshots of final application | `screenshots/` | NOT VERIFIED |
| P8 | Test report | Test report deliverable | NOT VERIFIED |
| P9 | Public repository or Git bundle | Repository and Git bundle | NOT VERIFIED |
| P10 | Fresh repository created after receiving assessment | Repository commit history | PARTIAL |
