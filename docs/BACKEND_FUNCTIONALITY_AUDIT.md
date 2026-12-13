# Backend Functionality and Security Audit

**Audit date:** 2026-12-13
**Backend:** FastAPI, SQLAlchemy 2, PostgreSQL, Pydantic, Alembic
**Scope:** API behavior, persistence, authentication and authorization, booking invariants, configuration, and dependency security.

## Executive result

The exercised backend workflows pass, including the PostgreSQL concurrency checks. The current dependency pins have no advisories reported by `pip-audit`. No critical or high application vulnerability was confirmed in this review.

**Readiness:** Functionally ready for the tested workflows; **production security readiness is conditional** on the deployment controls below. The audit did not change production configuration or application behavior.

## Evidence and scope

- Enumerated all **18 registered operations** from FastAPI OpenAPI.
- Backend suite: **70 passed, 4 PostgreSQL-only tests skipped** in the default SQLite run; the 4 PostgreSQL tests were run separately and passed.
- Backend statement coverage: **91% (811/891)**.
- Ran a migration-backed API workflow on an isolated disposable PostgreSQL database and checked event capacity, booking status, price snapshots, authorization, idempotency, and dashboard/bookings aggregates.
- Alembic reports revision `4f6d2a9c1b73` as the current revision and sole head.
- Frontend tests/build/lint are recorded in [FRONTEND_TEST_REPORT.md](./FRONTEND_TEST_REPORT.md); database checks are in [DATABASE_TEST_REPORT.md](./DATABASE_TEST_REPORT.md).
- No production database was used. Synthetic audit accounts and event records were written only to the disposable audit database; no test databases were deleted.

## Functional and data-integrity findings

| Area | Result | Evidence |
|---|---|---|
| Registration and login | Pass | Boundary validation, normalized email, duplicate protection, Argon2id password hashing, generic invalid-login response |
| JWT validation | Pass | HS256 is pinned, secret minimum is 32 characters, expiry/signature/malformed-token checks pass, deleted users are rejected |
| Authorization | Pass | Admin access is derived from the database user role; normal users are denied admin routes |
| Event management | Pass | Public list/search/detail, admin create/update/delete/seat operations, date and price filters, pagination, and capacity checks exercised |
| Booking | Pass | Capacity check and decrement occur under PostgreSQL row locking; price is snapshotted; retry keys are idempotent |
| Cancellation | Pass | Ownership and event-time checks apply; cancellation restores seats once; duplicate and concurrent cancellation are rejected |
| Persistence | Pass | PostgreSQL race tests preserve capacity invariants; model constraints cover unique keys, role values, and seat bounds |
| Error handling | Pass | Domain errors use the central application handler; route-level validation produces HTTP 422 |
| Search/query behavior | Pass | Event filters and admin booking filters/summaries are exercised; repository reads use eager loading or joined queries where related records are returned |

### Test-database guard

The original test configuration compared database URLs as raw strings. A regression test reproduced that a PostgreSQL URL using a different driver and username could identify the same host/database while bypassing the guard. The guard now compares parsed backend, host, port, and database identity, normalizes driver/default-port and common loopback aliases, and resolves SQLite file paths. Two focused regression cases pass. This changes test safety only; it does not affect application behavior.

The guard cannot prove that arbitrary DNS names resolve to the same server. Use the same canonical host spelling for `DATABASE_URL` and `TEST_DATABASE_URL`, and always give destructive integration tests a dedicated disposable database.

## Security findings and deployment actions

These are remaining risks or deployment checks, not confirmed exploitable application defects. They were not changed because they require a production session, hosting, or database decision.

| ID | Severity | Finding and evidence | Recommended action |
|---|---|---|---|
| SEC-01 | Medium | The frontend persists the bearer access token in `localStorage` ([AuthContext.tsx](../frontend/src/context/AuthContext.tsx)). A future same-origin XSS could read it. Static inspection found no `dangerouslySetInnerHTML`/`eval` use in the frontend sources checked. | For a production session redesign, prefer short-lived in-memory access tokens and a `Secure`, `HttpOnly`, `SameSite` refresh-cookie flow with rotation/revocation. Preserve CSRF protections if moving authentication to cookies. |
| SEC-02 | Medium | Login and registration have no application-level throttling ([auth.py](../backend/src/app/api/routes/auth.py)). | Add rate limiting at the gateway or a shared store-backed service; cover login and registration, and return a consistent `429`. Avoid process-local counters in a multi-instance deployment. |
| SEC-03 | Low | Logout clears browser state, but the backend issues stateless JWTs with a 30-minute default expiry and no revocation endpoint. A copied token can remain usable until expiry. | Decide whether immediate revocation is required. If it is, add a revocable refresh/session identifier or token-version strategy; otherwise document the bounded expiry. |
| SEC-04 | Medium | The SQLAlchemy engine does not require PostgreSQL TLS ([database.py](../backend/src/app/config/database.py)). TLS may be supplied by the URL/provider, but the application does not enforce it. | Require verified TLS (`sslmode=verify-full` or provider-equivalent) for production connections and use a least-privilege application role. Validate the final provider URL without exposing credentials. |
| SEC-05 | Low | The API configures CORS but does not configure HTTPS redirects or response security headers ([app.py](../backend/src/app/app.py)). Those may be supplied by a hosting proxy, which was not available to inspect. | Terminate HTTPS at the trusted edge; set HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, and `Referrer-Policy` at the frontend host/proxy. Verify the deployed response headers. |
| DEP-01 | Low | The frontend API client falls back to `http://localhost:8000` if `VITE_API_BASE_URL` is unset ([index.ts](../frontend/src/api/index.ts)). A production build without the variable will target each visitor's local machine. | Set the production API origin during the frontend build/deployment and verify it in the built artifact or smoke test. The fallback remains useful for local development. |

### Controls that checked out

- Password hashes use `pwdlib`'s recommended Argon2 configuration; responses do not include hashes.
- JWT algorithms are restricted to HS256; secrets are stored as `SecretStr`, have a 32-character minimum, and are not present in the example file.
- CORS origins are explicit and environment-configurable; there is no wildcard origin in the checked configuration. Set only the exact production frontend origins.
- Admin role checks reload the user from the database rather than trusting a client-supplied role claim.
- `.env` is ignored, the local backend `.env` is untracked, and no `.env` entry was found in the inspected Git history. `.env.example` contains placeholders only.
- Event banner URLs are restricted to HTTP(S) or local absolute paths. React sources checked did not contain unsafe HTML sinks.
- `pip-audit` reported no known vulnerabilities for runtime or development requirements; `npm audit` reported zero vulnerabilities.

## Remaining verification

The application code and tests cannot establish the production TLS termination, database TLS/permissions, frontend CSP/HSTS, production CORS list, or production API URL. Verify these against the actual deployment environment before calling the deployed system production-hardened.
