# Frontend Test Report

**Verification date:** 2026-12-13

## Results

| Check | Result |
|---|---|
| Vitest suite | **78 passed across 11 files** |
| TypeScript and production build | Passed |
| ESLint | Passed |
| Focused authentication and user-flow tests | **62 passed across 3 files** |

## Commands

Run from `frontend/`:

```powershell
npm test
npm run build
npm run lint
```

The focused authentication/user-flow command was:

```powershell
npx vitest run src/context/AuthContext.test.tsx src/pages/auth/ForgotPasswordPage.test.tsx src/pages/userFlows.test.tsx
```

## Coverage of behavior

- API request handling, response parsing, and error messages
- Authentication persistence and session refresh
- Login, registration, password-recovery form flows
- Event search and filter controls
- Booking confirmation, seat availability, and cancellation states
- Admin event and booking screens
- Event-image fallback behavior and route error boundaries
- Currency formatting, toast behavior, and document titles

## Run note

One full-suite run performed alongside other verification jobs had a timeout in
the password-recovery UI test. The test passed in isolation, and the complete
frontend suite then passed 78/78 when rerun without competing jobs. The timeout
was not reproducible in the final run; no assertion or test was removed.

## Scope limits

- The frontend test suite uses Vitest/jsdom; it does not replace browser-level
  verification.
- No accessibility-tree scan with axe was run as part of this verification.
- The prior Playwright run is historical and is summarized separately in
  [UI_UX_TEST_REPORT.md](./UI_UX_TEST_REPORT.md).
