# Code Review and Refactor Report

**Review date:** 2026-12-12

**Scope:** Repository structure, backend and frontend organization, application
quality, security posture, tests, and setup documentation. The cleanup retained
existing application behavior.

## Work completed

### Phase 1 — Audit

- Recorded the baseline: backend pytest **40 passed**; frontend Vitest **2
  passed**; frontend ESLint and production build passed.
- Confirmed `backend/.env` is ignored, is not tracked, and has no path history.
- Identified the configured JWT-secret fallback, lack of PostgreSQL concurrency
  tests, and sparse frontend behavior tests as follow-up risks.
- No cleanup candidate was deleted.

### Phase 2 — Structure

- Moved the FastAPI application under `backend/src/app` and kept the importable
  ASGI application separate from app construction.
- Grouped backend configuration, database models, authentication middleware,
  repositories, services, schemas, API routes, and utilities.
- Grouped frontend API access, auth context, route guards, reusable components,
  and feature pages for authentication, events, bookings, and administration.
- Preserved prompts, the assessment PDF, environment examples, and existing
  tests.

### Phase 3 — Code quality

- Extracted user, event, and booking persistence/query code into repositories;
  services retain business rules.
- Eager-loaded event relationships for user booking history to avoid per-booking
  relationship queries.
- Added an application-level handler for service/domain errors while preserving
  existing status codes and `{"detail": ...}` response bodies.
- Added pinned Ruff development tooling; lint and format checks pass for Python
  source, tests, and migrations. Existing test files were not reformatted.
- Isolated backend tests on in-memory SQLite by default; an explicit
  `TEST_DATABASE_URL` is rejected if it matches the configured application URL.
- Added an explicit, idempotent admin-bootstrap CLI that never promotes a
  regular user or resets an existing admin's credentials.
- Removed the JWT signing-key fallback. Startup now requires a secret of at
  least 32 characters, stored as a secret value, with validation errors that do
  not echo inputs.
- Bound event search text fields to 200 characters at the API boundary.
- Added PostgreSQL race tests for booking capacity and duplicate cancellation,
  plus focused frontend flow, search, validation, accessibility, and asset
  fallback tests.
- Added backend and frontend coverage collection; test fixtures now dispose
  their SQLite engines reliably.
- Retained the existing PostgreSQL row-locking approach and booking/cancellation
  business rules. Intentional boundary changes are required strong JWT
  configuration and a 200-character maximum for event-search text.

### Phases 4–5 — Review and documentation

- This report records remaining risks and verification results.
- Updated the root README with the `src`-layout run command, development
  dependencies, configuration, API reference, project layout, and design notes.
- Updated the assessment checklist and test report to match the current layout
  and test suite.
- Follow-up frontend work aligned password validation and API response types,
  connected debounced name/venue search, made booking confirmations
  refreshable, removed the redundant cancellation request, improved keyboard
  accessibility, and added a local image fallback.
- Added the verbatim cleanup request and follow-up directions as a supplemental
  prompt record; the original JSONL export remains unchanged.

## Verification

| Check | Baseline | Current |
|---|---:|---:|
| Backend pytest (SQLite default) | 40 passed | 50 passed, 2 PostgreSQL tests skipped |
| PostgreSQL concurrency tests | Not configured | 2 passed on disposable PostgreSQL |
| Frontend Vitest | 2 passed | 17 passed |
| Frontend ESLint | Passed | Passed |
| Frontend production build | Passed | Passed |
| Backend Ruff lint | Not configured | Passed |
| Backend Ruff format check | Not configured | Passed |
| PostgreSQL connectivity and schema revision | Not checked | Read-only check passed; revision matches head |
| Frontend-origin CORS preflight | Not checked | Passed |
| Backend statement coverage | 91% (672/737 statements) | 91% (672/737 statements) |
| Frontend line coverage | 0.68% (3/438 lines) | 58.13% (318/547 lines) |

Baseline coverage was backfilled by rerunning the original test selections;
the current frontend figure includes tests added during follow-up changes. The
default backend suite uses SQLite; separately marked PostgreSQL tests validate
row locks against a disposable PostgreSQL database.

## Findings and remaining work

### Medium

- **Frontend coverage remains incomplete.** The suite now covers registration,
  search, booking, cancellation, dialog/menu accessibility, image fallback,
  and admin booking filters, but admin event mutations and live API/database
  behavior still need focused verification.

### Low

- **Database error translation remains route-specific.** Domain exceptions use
  the shared handler; selected `IntegrityError` cases remain mapped in route
  handlers because their response messages/statuses differ.
- **Test client emits an upstream deprecation warning.** Starlette's
  `BlockingPortal` alias is deprecated; monitor the dependency chain for an
  upstream fix.
- **Generated local artifacts remain.** `frontend/.next`, `frontend/dist`,
  Python `__pycache__` directories, pytest caches, and the ignored backend
  `.coverage` database are generated artifacts. They were not removed because
  cleanup requires explicit approval.

## Review checklist

- [x] Feature-oriented frontend pages and layered backend structure
- [x] Persistence isolated in repositories
- [x] Booking business rules remain in services
- [x] Role guards applied to administrator routes
- [x] Request schemas and endpoint parameter validation remain in place
- [x] Domain errors translated through a central application handler
- [x] PostgreSQL row-locking strategy retained
- [x] PostgreSQL booking/cancellation concurrency tests added and run
- [x] Test database isolated from application database by default
- [x] First admin can be provisioned without public role escalation
- [x] JWT signing secret required and minimum length enforced
- [x] Search text request boundaries validated
- [x] Frontend login, booking, cancellation, and admin behavior tested
- [x] Development dependency audit clean
- [x] Backend and frontend coverage collection configured and run
- [x] Backend lint/format and frontend lint/build commands documented
- [x] Tests and API/setup documentation updated
- [ ] Expand frontend coverage beyond the core flows
- [ ] Collect a future baseline for coverage trend comparisons
- [ ] Ignored generated artifacts cleaned up after approval

## Commit history

The restructuring and code-quality work was committed in small Conventional
Commit steps with the required Copilot co-author trailer. Run `git log --oneline`
to inspect the repository history.
