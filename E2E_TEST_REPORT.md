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

| Severity | Fixed |
|---|---:|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |
| **Total** | **5** |

The defects are documented in [E2E_ISSUES.md](E2E_ISSUES.md).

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
