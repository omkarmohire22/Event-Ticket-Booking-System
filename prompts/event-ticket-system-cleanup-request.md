# Event Ticket Booking System Cleanup Request

This file preserves the cleanup request and its follow-up instructions from the
current Copilot session. The existing original JSONL session export is unchanged.

## Initial request

You are a senior software craftsperson doing a cleanup and code-review pass on my
"Event Ticket Booking System" (Incubyte Software Craftsperson Internship Assessment 2026).
Stack: React + Vite + Tailwind (frontend), Node/Express or FastAPI backend (detect which from
the repo), PostgreSQL. Goal: a clean, well-organized, reviewer-ready repository
with NO behavior changes.

## HARD RULES (read first)

1. Do NOT change behavior. All existing tests must pass before AND after every step.
   Run the test suites first and record the baseline. If tests fail before you start, stop and tell me.
2. Work in small, separate steps. One logical change = one commit. Never one giant commit.
3. Commit messages: Conventional Commits (refactor:, chore:, docs:, test:), and include the
   AI co-author trailer, e.g.
   `Co-authored-by: <AI tool name> <noreply email>`
4. NEVER delete or rewrite: the `prompts/` folder (AI history), the assessment PDF,
   git history, `.env.example`, or existing tests (you may refactor tests only to remove duplication).
5. NEVER commit secrets. Confirm `.env` is gitignored and not in history.
6. Before deleting anything, show me the list and the reason, then wait for my approval.

## PHASE 1 - AUDIT (no changes yet)

Produce a report covering:

- Full current file tree (excluding node_modules, .git, venv, dist).
- Unnecessary files: unused components/pages/hooks/utils, dead code, duplicate files,
  leftover scratch/test files, unused assets, commented-out code, stray console.log/print,
  build artifacts, __pycache__, .DS_Store, unused dependencies in package.json/requirements.txt
  (verify with a tool such as depcheck / knip / ts-prune or grep, don't guess).
- Code smells: long functions (>30 lines), deep nesting, duplicated logic, magic numbers/strings,
  business logic inside routes/controllers or React components, inconsistent naming,
  missing input validation, missing error handling, N+1 queries, unhandled promises.
- Security/quality: password hashing, JWT handling, role checks on admin routes,
  double-booking / race conditions in booking logic (transactions), CORS config,
  validation on every endpoint.
- Test gaps: untested business rules (capacity limits, duplicate booking, cancellation, admin-only access).

Rate every finding High / Medium / Low. Wait for my approval before Phase 2.

## PHASE 2 - RESTRUCTURE

Propose and (after approval) apply this layered structure, adapting names to my stack:

```text
backend/
  src/
    config/        (env, db connection)
    models/        (DB models/schema)
    repositories/  (DB access only)
    services/      (business rules: booking, events, auth)
    controllers/   (HTTP in/out only, thin)
    routes/
    middlewares/   (auth, role guard, error handler, validation)
    utils/
    app + server entry separated (so tests can import app)
  tests/           (mirrors src/ structure: unit + integration)
frontend/
  src/
    api/           (axios client + one module per resource)
    components/    (reusable UI, grouped by feature or ui/)
    pages/         (route-level screens: auth, dashboard, bookings, admin)
    hooks/
    context/       (auth state)
    routes/        (protected + admin route guards)
    utils/ constants/
    tests/ or colocated *.test.jsx
prompts/           (untouched)
README.md, .gitignore, .env.example at root
```

Rules: one responsibility per file; no circular imports; use path aliases or consistent
relative imports; update all imports; run tests after each move; use `git mv` so history is preserved.

## PHASE 3 - CODE QUALITY REFACTOR (file by file)

For EVERY source file, apply and explain briefly:

- Clean Code: intention-revealing names, small functions, single responsibility, early returns,
  no magic values (extract constants/enums), no duplication (DRY, but not over-abstracted).
- SOLID where it fits: business logic in services, DB in repositories, controllers thin.
- Consistent error handling: custom error classes + one central error-handling middleware;
  consistent JSON error shape and correct HTTP status codes.
- Validation at the boundary (Zod/Joi/Pydantic) for every request.
- Booking logic: wrap capacity check + seat decrement in a DB transaction (or row lock) to prevent overbooking.
- Frontend: split big components, extract custom hooks, loading/error/empty states, no business logic in JSX,
  accessible forms (labels, aria), no inline magic strings.
- Remove commented-out code and debug logs; add comments only for "why", not "what".
- Add/adjust a linter + formatter (ESLint + Prettier, or Ruff/Black) and run them across the repo.

Use red-green-refactor: if you find an untested business rule, write a failing test first,
commit it, make it pass, then refactor.

## PHASE 4 - CODE REVIEW REPORT

After refactoring, act as a strict reviewer and produce `docs/CODE_REVIEW.md` containing:

- What was changed and why (grouped by phase)
- Remaining issues / tech debt, with priority
- Test results and coverage before vs after
- Checklist: structure, naming, security, error handling, tests, README, commits

## PHASE 5 - DOCS & FINAL CHECK

- Update README: setup steps, env vars, run commands, test commands, folder structure,
  API endpoint table, design decisions, and the "My AI Usage" section.
- Ensure `prompts/` contains the full AI history including this cleanup prompt.
- Final run: install from scratch, run all tests, lint, build frontend, start both apps.
- Show `git log --oneline` so I can verify small, meaningful commits with AI trailers.

Start with Phase 1 only. Do not modify any file until I approve the audit.

This is the code review, code, and file-arrangement improvement phase.

## Follow-up instructions

- "now whats remaning"
- "how many phases"
- "start the phase 2 and complete the all 5 phases"
