# Authentication Test Report

**Verification date:** 2026-12-13

## Results

| Test group | Result |
|---|---|
| Backend authentication, authorization, JWT, and password-reset tests | **28 passed** |
| Frontend authentication and user-flow tests | **62 passed across 3 files** |
| Full frontend suite | **78 passed across 11 files** |
| Live SMTP delivery | Not tested; password-recovery email delivery is mocked in automated tests |

The frontend focused group includes authentication cases from the shared user
flow suite; its count overlaps the full frontend suite and should not be added
to it.

## Commands

Backend, from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q tests/test_auth_register.py tests/test_auth_login.py tests/test_authorization.py tests/test_jwt.py tests/test_password_reset.py
```

Frontend, from `frontend/`:

```powershell
npx vitest run src/context/AuthContext.test.tsx src/pages/auth/ForgotPasswordPage.test.tsx src/pages/userFlows.test.tsx
```

## Scenarios covered

- Registration validation, normalized email, and duplicate registration
- Valid login and invalid credentials
- JWT validation and authentication-required responses
- Admin-role authorization and guest/user route behavior
- Session restoration, current-user refresh, logout state, and expired-token
  handling
- Password-reset code request and password update flow
- Password mismatch rejection
- User-facing login, registration, and protected-flow navigation

## Scope limits

- Automated password-reset tests mock the mail service; SMTP credentials and
  delivery to a real mailbox were not exercised.
- Browser E2E authentication evidence is historical and is described in
  [UI_UX_TEST_REPORT.md](./UI_UX_TEST_REPORT.md).
- Rate limiting and production identity-provider behavior are outside these
  test results.
