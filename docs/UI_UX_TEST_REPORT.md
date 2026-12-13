# UI/UX Test Report

**Verification date:** 2026-12-13

## Current automated evidence

| Check | Result |
|---|---|
| Frontend Vitest suite | **78 passed across 11 files** |
| Shared user-flow tests | **57 passed** |
| TypeScript and production build | Passed |
| ESLint | Passed |
| Available screenshot samples | Login at desktop/mobile and registration at mobile size; see `docs/screenshots/` |

The user-flow tests cover login/register behavior, guest messaging, event
discovery/search and filters, booking confirmation, sold-out/started-event
disabled states, booking history, and cancellation feedback.

## Previously recorded browser run

The repository's earlier Playwright report recorded **16/16 Chromium tests
passing**, including responsive checks at 375px, 768px, and 1440px. That is
historical evidence; the browser suite was not rerun on this verification date.
The prior scenarios included authentication, role-gated admin routes,
booking/cancellation, API authorization, search, and horizontal-overflow
checks.

## Artifacts

- [Login desktop screenshot](./screenshots/login-desktop.png)
- [Login mobile screenshot](./screenshots/login-mobile.png)
- [Registration mobile screenshot](./screenshots/register-mobile.png)

## Not verified in this run

- Firefox browser compatibility
- Automated axe/WCAG scan
- Live browser console/network inspection across every route
- Visual checks for authenticated booking and admin screens at each viewport
- Live SMTP-dependent password recovery

The recorded browser results do not prove these untested areas. Run the current
Playwright suite only after confirming that its reset helper targets a
dedicated disposable database.
