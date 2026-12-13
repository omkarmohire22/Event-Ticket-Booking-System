# Full Project Audit

**Audit date:** 2026-12-12  
**Project:** TDD Kata – Event Ticket Booking System  
**Reference:** [Official assessment PDF](Event%20Ticket%20Booking%20System%20Incubyte%20Assessment.pdf)  
**Scope:** Read-only implementation audit, local test/build/lint execution, read-only PostgreSQL checks, and review of repository documentation and history. No application source changes or commits were made for this audit.

## Executive verdict

**Overall: Partially functional; not yet ready for final assessment submission.**

The current backend and frontend have substantial working implementations. The API covers the required flows; backend and frontend tests pass in the default configurations; the frontend builds and lints; PostgreSQL is reachable and is at the migration head; and the test report records successful PostgreSQL race tests against a disposable database.

This audit did not execute real-browser end-to-end flows. The default backend run skipped PostgreSQL-only concurrency tests because `TEST_DATABASE_URL` was not set in this audit process. Existing screenshots cover only login and registration and appear clipped/cropped. The worktree also contains modified, uncommitted files. GitHub publication, complete histories for every AI session, assessment receipt date, and full submission packaging were not verified.

## Project architecture

```text
React pages/components
  └── AuthContext, route guards
       └── frontend/src/api/index.ts (fetch, JSON, Bearer JWT)
            └── FastAPI routes (backend/src/app/api/routes)
                 └── services (business rules)
                      └── repositories (SQL queries and commits)
                           └── SQLAlchemy models / PostgreSQL
                                └── Alembic migration
```

The source layout matches the diagram: route handlers depend on services, services use repositories, and repositories perform SQLAlchemy operations. The React API client targets `/api/...` endpoints on `VITE_API_BASE_URL`. Backend CORS uses configured origins.

## Evidence gathered

### Directly executed during this audit

| Check | Result |
|---|---|
| Backend `python -m pytest -q` | **50 passed, 2 skipped**. The skipped tests are the explicitly marked PostgreSQL concurrency tests. |
| Frontend `npm test -- --reporter=dot` | **17 passed** across 4 test files after frontend follow-up. |
| Frontend `npm run build` | **Passed**, including `tsc -b` and Vite production build. |
| Frontend `npm run lint` | **Passed**. |
| Responsive browser check | No horizontal overflow on the events error/empty state at 320px, 375px, 768px, 1024px, or 1280px; backend unavailable. |
| Backend Ruff lint | **Passed**. |
| Backend Ruff format check | **Passed**, 33 files already formatted. |
| PostgreSQL `SELECT 1` | **Passed** against database `event_ticket_booking`; no secrets were printed. |
| Applied Alembic revision | `e9df62388110`, matching the sole repository head. Read-only query. |
| Backend `GET /health` | **HTTP 200**, body `{"status":"ok"}` after starting the documented src-layout app. |
| Frontend server | Started for responsive verification; the UI loaded, but the backend API was unavailable, so no live data workflow was claimed. |
| Repository worktree | Pre-existing changes were preserved; additional frontend and directly related documentation changes are uncommitted. |

### Existing recorded evidence (not rerun in this audit)

The [test report](TEST_REPORT.md) records 91% backend statement coverage (672/737), 58.13% current frontend line coverage (318/547), two passing PostgreSQL concurrency tests on a disposable database, successful CORS preflight, and clean dependency audits at report time. This audit confirms that the concurrency tests exist, but its own default pytest run skipped them.

## Completion index

The requested percentage is a **readiness index, not an Incubyte score**. It uses 22 assessment/readiness checkpoint groups in the table below: `PASS = 1`, `PARTIAL = 0.5`, `NOT VERIFIED = 0`; optional deployment is excluded. It deliberately does not imply equal real-world risk.

| # | Checkpoint | Status |
|---:|---|---|
| 1 | FastAPI REST backend and required route families | PASS |
| 2 | Persistent PostgreSQL configuration and migration | PASS |
| 3 | Registration, login, JWT, protected routes | PASS |
| 4 | Admin event CRUD and adding seats | PASS |
| 5 | Upcoming event listing and backend search filters | PASS |
| 6 | Booking rules and PostgreSQL concurrency | PARTIAL |
| 7 | Booking history, ownership, cancellation and seat restoration | PASS |
| 8 | Required React/HTML/CSS/Tailwind SPA | PASS |
| 9 | Authentication UI connected to backend | PARTIAL |
| 10 | Event discovery and filters integrated with backend | PARTIAL |
| 11 | Booking UI connected to backend | PARTIAL |
| 12 | Booking-history/cancellation UI connected to backend | PARTIAL |
| 13 | Admin screens, protections and operations | PARTIAL |
| 14 | Responsive/accessibility behavior verified in browser | PARTIAL |
| 15 | TDD practices evidenced by Git history | PARTIAL |
| 16 | Maintainable layered code and static quality checks | PASS |
| 17 | README and setup instructions | PASS |
| 18 | Screenshot deliverable | PARTIAL |
| 19 | Test report and test evidence | PASS |
| 20 | Complete history for every AI session | PARTIAL |
| 21 | Fresh-repository timing requirement | NOT VERIFIED |
| 22 | Public repository or validated bundle | NOT VERIFIED |

**Index: 15 / 22 = 68.2%.** The comparatively low figure reflects deliverable and browser-verification gaps as well as partial end-to-end evidence; it does not mean only 68.2% of code works.

## Major risks and findings

1. **Submission evidence is incomplete.** Desktop/mobile login and registration screenshots are present, but event, booking, cancellation and admin screens are absent; complete AI history for every session, public repository/bundle evidence, and receipt-date evidence are not established.
2. **Real browser workflows remain unverified.** Component tests mock API calls. They do not prove that the browser, frontend, configured PostgreSQL database, and backend operate together end to end.
3. **Search integration is connected but not live-E2E verified.** Free-text search is debounced and queries backend name and venue filters separately; focused frontend/API-client tests cover the merge, but the backend was unavailable during browser verification.
4. **Frontend test coverage is improved but incomplete.** Current line coverage is 58.13%. Admin event mutations and real API/database behavior still lack focused end-to-end coverage.
5. **Working tree is not submission-clean.** Several modified files are not committed. The assessment requires all work to be included in the repository or bundle.
6. **Screenshots are limited in scope.** Current saved images show authentication only, not a representative end-to-end application.
7. **Production hardening remains.** Tokens are kept in `localStorage`, authentication endpoints have no application-level rate limiting, and remote event/auth artwork still needs source/license review despite the local fallback.

## Assessment readiness

| Area | Assessment |
|---|---|
| Backend functionality | Strong implementation; default suite passes. PostgreSQL-specific race checks are present and reported as passing separately, but skipped in this audit's default run. |
| Frontend functionality | Feature screens and API calls exist; key flows have component tests. Real browser/API workflows are unverified. |
| Database | PostgreSQL is reachable read-only; migration revision matches head; model constraints and foreign keys are present. |
| Integration | Endpoint paths and payloads align in the API client; search now reaches backend name/venue filters. No full browser-to-PostgreSQL workflow was run. |
| Security/data integrity | JWT secret requirements, password hashing, role checks, SQL parameterization, database constraints, transactions, and row locks are present. `localStorage` XSS exposure and missing rate limits remain concerns. |
| TDD/Git | Descriptive commits and Copilot trailers are evident. Strict RED-before-GREEN chronology and assessment receipt date cannot be proven from available records. |
| Deliverables | README, test report, official PDF, prompt material and screenshots exist; screenshots, session completeness, clean committed state, and submission target remain incomplete/unverified. |

## Audit boundaries

- No registration, booking, cancellation, or admin mutation was sent to the configured application database.
- PostgreSQL verification was limited to `SELECT 1`, reading the database name and Alembic version.
- The database race tests were not run in this audit because no dedicated `TEST_DATABASE_URL` was configured.
- No complete browser E2E or responsive viewport run was performed.
- Dependency audit results are cited from the existing report, not rerun here.
- This report does not modify or certify the independently modified files in the worktree.

See [backend audit](BACKEND_AUDIT.md), [frontend audit](FRONTEND_AUDIT.md), [integration audit](INTEGRATION_AUDIT.md), and [missing-features roadmap](MISSING_FEATURES.md).
