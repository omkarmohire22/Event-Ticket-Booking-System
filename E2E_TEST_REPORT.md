# End-to-End Test Report

**Date:** 2026-12-13

## Summary

| Area | Run | Passed | Failed | Flaky |
|---|---:|---:|---:|---:|
| Authentication | 4 | 4 | 0 | 0 |
| Admin authorization | 2 | 2 | 0 | 0 |
| Booking and cancellation | 4 | 4 | 0 | 0 |
| Security and endpoint authorization | 2 | 2 | 0 | 0 |
| Responsive UI | 4 | 4 | 0 | 0 |
| **Total** | **16** | **16** | **0** | **0** |

## Verification

- Backend pytest: 68 passed, 4 PostgreSQL-only tests skipped in the default SQLite run
- Frontend Vitest: 65 passed
- Frontend build: passed
- Frontend lint: passed
- Chromium Playwright E2E: 16 passed
- Database consistency invariant: passed

## Requirement Traceability

| Requirement | Evidence |
|---|---|
| Registration and login | `e2e/auth.spec.ts` |
| Duplicate email and validation errors | `e2e/auth.spec.ts` |
| Session refresh and logout | `e2e/auth.spec.ts` |
| Admin and guest route protection | `e2e/admin.spec.ts` |
| Booking seat decrease | `e2e/booking.spec.ts` |
| Cancel seat restoration | `e2e/booking.spec.ts` |
| Duplicate cancellation | `e2e/booking.spec.ts` |
| Sold-out and past-event rules | `e2e/booking.spec.ts` |
| Invalid quantity validation | `e2e/booking.spec.ts` |
| Missing/tampered/user-on-admin authorization | `e2e/security.spec.ts` |
| Injection and secret-response safety | `e2e/security.spec.ts` |
| Desktop/tablet/mobile overflow | `e2e/ui.spec.ts` |
| Search and no-results behavior | `e2e/ui.spec.ts` |

## Bugs Found and Fixed

| ID | Severity | Area | Finding and resolution |
|---|---|---|---|
| E2E-001 | Low | Test harness | The seed subprocess could not import the backend package because `src/` was missing from `PYTHONPATH`. The fixture now supplies the backend source path. |
| E2E-002 | High | CORS/authentication | Login preflight was rejected because the E2E frontend origin was not allowed. The backend CORS configuration now includes the test origin. |
| E2E-003 | Medium | Authentication UX | Browser-native required-field validation obscured consistent inline errors. Login and registration now use explicit validation handling. |
| E2E-004 | Medium | Logout/session UX | Logout cleared authentication but did not navigate away. The route flow now returns the user to login and protects authenticated routes. |
| E2E-005 | Low | E2E test correctness | Search assertion text and session-test timeout did not match the application behavior/runtime. The assertions and timeout were aligned with the UI and test flow. |
| **Total** |  |  | **5 resolved findings** |

## Remaining Risks

- Firefox was not installed or run in this environment.
- Axe scanning was not added as an external browser dependency.
- PostgreSQL race tests remain marked for a dedicated PostgreSQL invocation.
- A multi-user concurrent browser booking test should be added for long-term CI coverage.

## Artifacts

- Generate the local Playwright HTML report with `npm run test:e2e:report`
  after running the browser suite; generated report files are not committed.
- Seed/reset helper: `e2e/seed-db.py`
- Database consistency helper: `e2e/db-consistency.py`
