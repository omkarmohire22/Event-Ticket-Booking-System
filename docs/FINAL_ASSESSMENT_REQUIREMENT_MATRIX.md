# Final Assessment Requirement Matrix

**Primary source:** [Official Incubyte assessment PDF](Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)
**Verification date:** 2026-12-13

Statuses are evidence-based. A source implementation alone is not treated as
proof of a complete end-to-end workflow.

| No. | Official Requirement | Implementation Location | Verification Method | Status | Evidence | Remaining Work |
|---:|---|---|---|---|---|---|
| 1 | Use an allowed REST backend technology | `backend/src/app/` | Source review, pytest, OpenAPI | PASS | Python/FastAPI application; live OpenAPI returned 15 paths | None |
| 2 | Use persistent database storage, not memory-only | `backend/src/app/config/database.py`, Alembic | Read-only PostgreSQL connection and migration check | PASS | PostgreSQL 18.4; `users`, `events`, and `bookings` tables exist; current revision equals sole head `4f6d2a9c1b73` | None |
| 3 | Register and log in users | `backend/src/app/api/routes/auth.py`, `frontend/src/pages/auth/` | Backend tests and previously recorded browser suite | PASS | Current backend suite passed; previous Playwright report covers auth flows | None |
| 4 | Token-based authentication secures protected endpoints | `backend/src/app/utils/security.py`, `backend/src/app/middlewares/auth.py` | Source and backend authorization tests | PASS | JWT validation, expiration, and protected route dependencies are present and tested | None |
| 5 | `POST /api/auth/register` | `backend/src/app/api/routes/auth.py` | API tests and prior Playwright run | PASS | Route, validation, password hashing, and duplicate-email behavior are covered | None |
| 6 | `POST /api/auth/login` | `backend/src/app/api/routes/auth.py` | API tests and prior Playwright run | PASS | Login and invalid-credential behavior are covered; frontend receives token and user | None |
| 7 | Admin-only `POST /api/events` | `backend/src/app/api/routes/events.py`, admin event UI | Backend tests and source review | PARTIAL | Admin authorization and event creation are implemented; no live create-event workflow was run in this review | Capture or rerun a safe admin create workflow |
| 8 | `GET /api/events` lists upcoming events | `backend/src/app/api/routes/events.py`, `EventsPage.tsx` | Backend tests and prior browser suite | PASS | Upcoming-event query and UI integration exist; previous E2E report covers event discovery | None |
| 9 | Search by name, venue, category, date range, and price range | `backend/src/app/services/event_service.py`, `EventsPage.tsx` | Backend filter tests, API-client tests, prior browser report | PARTIAL | Combined backend filters and frontend search integration exist; all filter combinations were not re-exercised live | Verify combined filters in a live workflow |
| 10 | Admin-only `PUT /api/events/{id}` | `backend/src/app/api/routes/events.py`, admin event UI | Backend tests and source review | PARTIAL | Update path and validation are present; live update workflow was not run in this review | Capture or rerun a safe admin update |
| 11 | Admin-only `DELETE /api/events/{id}` | `backend/src/app/api/routes/events.py`, admin event UI | Backend tests and source review | PARTIAL | Deletion protection for booked events is implemented; live deletion was not run | Verify only against a disposable test event/database |
| 12 | Authenticated booking endpoint deducts requested seats | `backend/src/app/services/booking_service.py`, event detail UI | Backend tests and prior PostgreSQL Playwright run | PASS | Previous E2E report records booking and seat decrease; booking rules are covered by pytest | None for the reported run |
| 13 | Admin-only `POST /api/events/{id}/add-seats` | Event route/service, admin event UI | Backend tests and source review | PARTIAL | Seat update path and validation exist; live admin mutation was not rerun | Verify against a disposable test event/database |
| 14 | `GET /api/bookings/me` returns the authenticated user's bookings | Booking route/service and `BookingsPage.tsx` | Backend tests and prior browser run | PASS | Ownership-scoped route and booking-history flow are covered | None for the reported run |
| 15 | Owner-only cancellation endpoint | Booking route/service | Backend tests and prior browser run | PASS | Ownership checks and unauthorized cancellation rejection are covered | None for the reported run |
| 16 | Events contain unique ID, code, name, venue, category, date/time, price, and seats | `backend/src/app/db/models.py`, event schemas | Model/schema review and live schema inspection | PASS | Required columns and uniqueness are present in PostgreSQL | None |
| 17 | Event codes are unique and duplicates rejected | Event model, schema, event service | Database constraint and backend tests | PASS | Unique event code constraint and duplicate handling are present | None |
| 18 | Ticket count is a whole number, at least one, and within availability; rejected requests do not deduct seats | Booking schema/service | Backend tests and prior E2E report | PASS | Strict positive integer and seat checks are implemented and covered | None |
| 19 | Past events cannot be booked | Booking service | Backend tests and prior E2E report | PASS | Past-event rejection is implemented and tested | None |
| 20 | Booking records user, event, quantity, total at booking price, timestamp, and status | Booking model/service | Model review, backend tests, read-only data checks | PASS | Required fields and price snapshot exist; current persisted totals were consistent | None |
| 21 | Cancellation is owner-only, before start, single-use, and restores seats | Booking service/repository | Backend tests and prior E2E report | PARTIAL | Sequential cancellation, ownership, and seat restoration are covered; concurrent cancellation was not reverified | Run cancellation race test on disposable PostgreSQL |
| 22 | Frontend uses HTML5, CSS3, Tailwind, and React SPA | `frontend/src/`, `frontend/package.json` | Dependency/source review and production build | PASS | React/TypeScript/Vite/Tailwind project builds successfully | None |
| 23 | Registration and login forms | `frontend/src/pages/auth/` | Vitest, prior E2E report, genuine screenshots | PASS | Forms loaded at 1440px and 375px; prior E2E report covers authentication | None for implementation |
| 24 | Homepage/dashboard displays upcoming events | `frontend/src/pages/events/EventsPage.tsx` | Source, tests, prior E2E report | PASS | Event listing implementation and previous event-discovery run are recorded | None for the reported run |
| 25 | Frontend search and filter controls | `EventsPage.tsx`, API client | Vitest and previous browser evidence | PARTIAL | Search and filter wiring exist; all filters were not verified together in the current browser run | Complete live filter verification |
| 26 | Book action selects quantity and is disabled for sold-out/started events | Event detail/list pages | Vitest, backend tests, prior E2E report | PASS | Quantity/availability and sold-out/past-event behavior are covered | None for the reported run |
| 27 | My Bookings page lists bookings with eligible cancellation | `frontend/src/pages/bookings/` | Vitest, backend tests, prior E2E report | PASS | History and cancellation flows are implemented and previously exercised | None for the reported run |
| 28 | Admin UI supports create, update, delete, and add seats | `frontend/src/pages/admin/` | Source, component/API tests, prior admin route E2E | PARTIAL | UI and API operations exist; not every live mutation was verified | Complete safe admin workflow verification |
| 29 | Interface is visually appealing and responsive | `frontend/src/styles.css`, pages | Prior Playwright viewport run and current screenshots | PARTIAL | Previous report covers 375px, 768px, and 1440px; current screenshots cover auth and signed-out events only | Capture authenticated screens at required widths |
| 30 | Demonstrate test-first Red-Green-Refactor development | Git history and tests | Commit/test chronology review | PARTIAL | Tests and descriptive commits exist; history does not prove a failing test preceded each implementation | Provide authentic contemporaneous TDD evidence; do not reconstruct history |
| 31 | Clean, readable, maintainable code | Backend/frontend modules | Ruff, ESLint, TypeScript, production build, source review | PASS | Current lint, type-check/build, and backend quality checks pass | None identified in this review |
| 32 | Frequent descriptive Git commits | Git history | Current commit history | PARTIAL | 35 commits; recent messages are descriptive; this alone does not establish every change's development sequence | Review history and ensure remaining work is committed |
| 33 | AI-assisted commits include accurate co-author trailers | Git commit bodies | Recent commit inspection | PARTIAL | Recent commits include the Copilot trailer; not every AI-assisted commit was audited | Verify all relevant commits without fabricating or rewriting history |
| 34 | README explains project and setup/run instructions | `README.md` | Documentation review | PASS | Overview, architecture, PostgreSQL, environment, migrations, run commands, APIs, and tests are documented | None |
| 35 | README has detailed `My AI Usage` section | `README.md` | Documentation review | PASS | Tools, use, review responsibility, and reflection are stated; unsupported tools are not claimed | None |
| 36 | README includes genuine screenshots of the final application | `README.md`, `docs/screenshots/`, `screenshots/` | Live browser capture and link review | PARTIAL | Login, registration, and signed-out event-page captures exist; no authenticated booking/admin workflow captures | Capture remaining workflows only on a safe test environment |
| 37 | Test report records actual suite results | `docs/FRONTEND_TEST_REPORT.md`, `docs/DATABASE_TEST_REPORT.md`, `docs/AUTH_TEST_REPORT.md`, `docs/UI_UX_TEST_REPORT.md` | Test execution and report review | PASS | Current backend 81 passed/4 skipped; frontend 78 passed; prior 16/16 Chromium E2E is explicitly labeled historical | Run PostgreSQL-only concurrency tests when a disposable test URL is available |
| 38 | Preserve complete original AI histories in root `prompts/` | `prompts/` | File inventory and README review | NOT VERIFIED | One original Copilot JSONL export and supplemental prompt records exist; all-session completeness cannot be proven | Owner must add any missing original exports |
| 39 | First commit is after assessment receipt | Git history | First commit date compared with receipt date | NOT VERIFIED | First commit is `93938c9`, dated 2026-12-11; receipt date is unavailable | Confirm actual receipt date |
| 40 | Repository is new for this kata and not reused | Git origin/history | Local Git evidence | NOT VERIFIED | Local history starts with project initialization; prior-assessment reuse cannot be established locally | Owner confirmation or other provenance evidence |
| 41 | Submit a public GitHub repository link or verified Git bundle | Git remote and repository state | Local remote name and worktree inspection | NOT VERIFIED | `origin` exists; visibility and a verified bundle were not established | Confirm submission route and public visibility or produce/verify a bundle |
| 42 | Ensure final work is included in submission | Git worktree/submission target | `git status` | FAIL | Source, README, report, test, and screenshot changes remain uncommitted | Review and commit/publish only after owner authorization |
| 43 | Avoid plagiarism and copied work | Repository provenance | Available local evidence | NOT VERIFIED | Source review cannot prove originality against all external projects | Owner must attest to provenance; no automated claim is made |
| 44 | Optional deployment link | README/deployment configuration | Documentation review | NOT APPLICABLE | Deployment is explicitly optional in the assessment | None |

## Summary

| Status | Count |
|---|---:|
| PASS | 24 |
| PARTIAL | 13 |
| FAIL | 1 |
| NOT VERIFIED | 5 |
| NOT APPLICABLE | 1 |
| **Total** | **44** |

The 44 entries consist of 43 mandatory requirements and one optional
deployment item.

**Remaining mandatory work:** 19 rows are partial, failed, or unverified.
The project is **not ready for submission** until the outstanding evidence,
history/submission decisions, and uncommitted work are resolved.

## Additional Checks Requested in the Completion Instructions

These are tracked separately and do not change the official-PDF totals above.

| Requirement | Evidence | Status | Remaining Work |
|---|---|---|---|
| Booking ID is persisted and presented on confirmation/history | Booking primary key, confirmation/history implementation, and recorded confirmation tests | PASS | None identified |
| Booking ID supports admin identification where implemented | Admin booking reference/status filtering is covered by the existing focused tests | PASS | None identified |
| Idempotent booking retries do not duplicate a booking | Existing backend and frontend retry-key tests; previous isolated API smoke run | PASS | None identified |
| Simultaneous PostgreSQL bookings cannot oversell | Row locking and PostgreSQL test cases exist; four current PostgreSQL tests were skipped | PARTIAL | Run against a dedicated disposable PostgreSQL database |
| Exact three-ticket booking/cancellation before/after workflow on current database | Current database was inspected read-only; no test transaction was performed against it | NOT VERIFIED | Use a safe isolated database and record the before/after evidence |
| All requested responsive widths (375px, 768px, 1280px) across authenticated workflows | Previous E2E report covers 375px, 768px, and 1440px; current captures cover auth and signed-out views | PARTIAL | Verify 1280px and authenticated workflows |
