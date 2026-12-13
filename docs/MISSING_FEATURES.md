# Missing Features and Prioritized Actions

**Audit date:** 2026-12-12  
**Mode:** Follow-up frontend fixes applied for MF-07, MF-08, and MF-10; verification and remaining submission gaps are recorded per item. Items marked `Open` remain unresolved or unverified.

Priority definitions follow the user-provided audit instructions:

- **P0:** Critical run blocker or major core feature failure
- **P1:** Missing/unverified official submission requirement
- **P2:** Important integration, testing, validation, reliability or UX improvement
- **P3:** Optional production hardening or minor polish

## Prioritized issue table

| ID | Area | Missing feature / problem | Evidence | Priority | Required fix / verification | Estimated effort | Status |
|---|---|---|---|---|---|---|---|
| MF-01 | Submission/screenshots | Screenshots now show desktop/mobile login and registration, but no event, booking, cancellation or admin workflows. | `docs/screenshots/login-desktop.png`, `docs/screenshots/login-mobile.png`, and `screenshots/register-desktop.png`. | P1 | Capture clean, full-page real application screenshots for event discovery, event detail/booking, booking history and admin at desktop and mobile sizes; link them in README. Do not use mock data. | 1–2 hours | Partial |
| MF-02 | AI policy | Cannot establish that `prompts/` includes the complete original history of every AI session used on this assessment. | `prompts/` contains one Copilot JSONL export and a supplemental cleanup request; completeness is not independently provable. | P1 | Compare each AI tool/session used with its original export/share link, preserve exports verbatim, redact only permitted sensitive values, and add missing histories. Never reconstruct or fabricate an export. | 1–3 hours | Open |
| MF-03 | Submission packaging | Modified working-tree files will not be included in a Git submission/bundle until committed. | `git status --short` showed modified `README.md`, backend environment/dependency files and `docs/TEST_REPORT.md` at audit start. | P1 | Review each diff, ensure no local secrets or generated artifacts are staged, commit intended work using the required AI trailer, then verify clean status and bundle/repository contents. This audit did not commit. | 30–60 minutes | Open |
| MF-04 | Repository eligibility | Public repository or validated bundle and the required “first commit after receiving assessment” condition are not proven. | Git history shows initial commit dated 2026-12-11; assessment receipt date and publication/bundle are not available in local evidence. | P1 | Record the actual received date and compare it with the first commit; confirm repository visibility or create/verify the required bundle after all intended work is committed. Do not alter history. | 30–60 minutes | Unverified |
| MF-05 | TDD evidence | Descriptive commits and test additions exist, but full RED → GREEN → REFACTOR sequence for required features cannot be established. | `git log` has tests and implementation milestones, but tests added in later commits do not prove historical tests were written first. | P1 | Preserve genuine future TDD with focused test-first commits for remaining changes; be transparent about unavailable earlier evidence. Do not rewrite history or claim reconstructed RED commits. | Ongoing | Partial |
| MF-06 | End-to-end verification | Full real-browser user/admin workflows were not executed against the backend and PostgreSQL. | Frontend tests stub `api.*`; current audit's app server check covered `/health` only. | P2 | Use a dedicated test database and real app servers; record browser network results and database state for signup/login, search, booking, cancellation, admin CRUD and unauthorized access. | 2–4 hours | Open |
| MF-07 | Frontend search integration | Free-text name/venue query filters use backend search; the client merges both result sets. | Debounced `EventsPage` call; `api.searchEvents` issues name and venue requests and de-duplicates by ID. | P2 | Completed in the current worktree. Automated coverage is reported, but there is no live backend browser verification. | — | Resolved |
| MF-08 | Registration validation | Frontend password checks and hint match backend length and character requirements. | 8–128 characters, lowercase, uppercase, digit, and special character are checked before submit. | P2 | Completed in the current worktree. The backend remains the enforcement authority. | — | Resolved |
| MF-09 | Admin event management | Admin UI lists only upcoming events and therefore cannot find past events to manage. | `AdminEventsPage.tsx` calls `api.events`; backend `GET /api/events` and search return upcoming events only. | P2 | Decide whether past event management is in assessment scope; if required, add an admin inventory query/route or clearly document policy, then test past-event CRUD. | 2–4 hours | Open |
| MF-10 | API contract typing | Login, cancellation, add-seats, and delete response types now match the backend response shapes. | Updated interfaces in `frontend/src/api/index.ts`; cancellation UI consumes the returned message and restored-seat count. | P2 | Completed in the current worktree. No separate live API contract run was performed during this follow-up. | — | Resolved |
| MF-11 | Frontend test coverage | Focused tests now cover registration policy, search debounce/merge, confirmation rehydration, cancellation, dialogs, mobile navigation, and image fallback. | 17 Vitest tests pass; current line coverage is 58.13% (318/547). Admin event CRUD and live API/database behavior remain untested. | P2 | Add targeted tests for remaining admin mutations and network/API error cases as needed. | 4–8 hours | Partial |
| MF-12 | Responsive/accessibility evidence | The events error/empty layout and interaction semantics were checked, but full live-page and assistive-technology verification remains outstanding. | Browser measurements at 320/375/768/1024/1280px found no horizontal overflow; modal keyboard behavior is unit-tested. Backend was unavailable during browser checks. | P2 | Run the same checks with live data and verify screen-reader behavior; test tab/focus and mobile menu across remaining routes. | 2–4 hours | Partial |
| MF-13 | UI assets | Remote Google-hosted images now have a local fallback illustration. | `EventImage` fallback is tested; remote source licensing/provenance remains unverified. | P2 | Confirm asset source/license and verify blocked-image behavior in a real browser. | 1–3 hours | Partial |
| MF-14 | Documentation consistency | README concurrency note now matches the test report: dedicated PostgreSQL race tests are reported passed; the default suite skips them without `TEST_DATABASE_URL`. | Updated README design note; `docs/TEST_REPORT.md`; `backend/tests/test_postgres_booking_concurrency.py`. | P2 | Completed in documentation. Keep future reports clear about default skips versus dedicated PostgreSQL runs. | — | Resolved |
| MF-15 | Fresh install reproducibility | Existing report says clean `npm ci` was blocked by a running process/disk-space limit; no clean install was confirmed. | `docs/TEST_REPORT.md` notes installation limitation; existing node_modules build/test succeeds. | P2 | In an environment with adequate space, run `npm ci` from `frontend/` and rerun tests/build/lint; report exact results. | 30–90 minutes | Open |
| MF-16 | Production security | No app-level login/register throttling; browser JWT is stored in `localStorage`. | `AuthContext.tsx`; backend auth routes; root README security checklist. | P3 | Add trusted-edge rate limiting before public deployment; assess XSS defenses and token storage/session design. If moving to cookies, design CSRF protections too. | 1–3 days | Open |
| MF-17 | Admin historical event query | Backend has no dedicated `GET /api/events/{id}` route and event lookup for UI comes from the upcoming list. | `backend/src/app/api/routes/events.py`; `EventDetailsPage.tsx`. | P3 | Consider a detail/admin retrieval endpoint if single-event access or historical records are required; add access-control and not-found tests. | 2–4 hours | Open |

No P0 issue was found in the direct checks: frontend tests, build and lint pass; earlier backend health, PostgreSQL read-only query and migration-head checks remain as recorded. This does not constitute a complete production or live browser audit.

## Recommended fix order

1. **MF-03 / MF-04:** Review and safely package all intended work; verify repository eligibility without rewriting history.
2. **MF-02:** Reconcile the `prompts/` directory against all original AI session exports.
3. **MF-01:** Replace/add representative, uncropped final-application screenshots.
4. **MF-06:** Run full browser workflows on an isolated test database; retain actual evidence.
5. **MF-09 / MF-11 / MF-12:** Clarify admin historical-event scope and complete remaining UI/accessibility verification.
6. **MF-15:** Verify clean dependency installation in an environment with adequate space.
7. **MF-05:** Use test-first commits for future fixes and document historical TDD limitations honestly.
8. **MF-13 / MF-16 / MF-17:** Confirm remote asset provenance, production hardening and optional retrieval improvements.

## Estimates and priorities are advisory

Effort estimates are rough engineering estimates, not measured commitments.
P1 denotes assessment/submission requirements or evidence; P2 denotes
important verification/quality gaps; P3 denotes production or optional
improvements. Resolved and partial statuses refer only to the scoped follow-up
changes and do not imply a complete live end-to-end audit.
