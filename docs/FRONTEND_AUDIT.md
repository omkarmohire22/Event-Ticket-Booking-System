# Frontend Audit

**Audit date:** 2026-12-12  
**Scope:** React/Vite source, routes, API client, tests, styles, screenshots, build, lint, and responsive browser checks.

## Structure and routes

The application is a React SPA built with TypeScript, Vite, Tailwind CSS and
React Router. `App` creates the auth context and route table; the shared shell
contains header/navigation; feature pages are separated into `pages/`.

| Route | Page/component | Access |
|---|---|---|
| `/login` | `LoginPage` | Public |
| `/register` | `RegisterPage` | Public |
| `/events` | `EventsPage` | Authenticated |
| `/events/:eventId` | `EventDetailsPage` | Authenticated |
| `/bookings` | `BookingsPage` | Authenticated |
| `/booking-confirmation?bookingId=...` | `BookingConfirmationPage` | Authenticated; rehydrates from booking history |
| `/admin` | `AdminEventsPage` | Admin |
| `/admin/bookings` | `AdminBookingsPage` | Admin |
| `/forbidden`, unmatched paths | `ErrorPage` | Informational |

`ProtectedRoute` checks presence of auth state. `AdminRoute` also checks the
stored role; the backend independently enforces the real authorization
boundary.

## Feature audit

### Authentication

- Registration and login forms call `api.register` and `api.login`.
- Frontend registration now checks the backend's 8–128 character policy and
  requires lowercase, uppercase, a number, and a special character. The input
  limit and visible hint match those rules.
- Login stores token/user through `AuthContext`; that provider persists them in
  `localStorage` and calls `/api/auth/me` after loading a saved token.
- 401 current-user responses clear the session. Other connectivity/API errors
  do not clear it and are handled at the affected page.
- Logout removes local values. Since JWT is stateless, it does not revoke a
  token already copied elsewhere; expiry limits its lifetime.
- User-flow tests mock API functions. There was no real browser signup/login
  against the configured PostgreSQL DB in this audit.

### Event discovery

- Events page fetches upcoming events and renders loading, error, empty and
  result states.
- Category/date/price filters call backend search. Free text is debounced by
  300 ms and sent through separate backend name and venue searches; results
  are merged by event ID so a venue-only match is not lost.
- Event details are found by fetching all upcoming pages and selecting the
  matching ID; there is no dedicated event detail endpoint.
- Book buttons are disabled for sold-out and started events. The card button
  navigates to event details before the user selects quantity and confirms.
- Event card, detail, and auth artwork retain their remote sources and now
  fall back to a local event illustration if an image request fails. Asset
  provenance/license review remains open.

### Booking and cancellation

- Event details shows current price, quantity stepper, calculated total, and
  confirmation dialog. Quantity is constrained by available seats; duplicate
  submission is disabled while booking is in progress.
- Booking sends a real request via `POST /api/events/{id}/book`; success
  navigates to a confirmation view with server response data.
- Confirmation URLs include the booking ID. A direct visit or refresh
  rehydrates the booking from the existing `/api/bookings/me` endpoint.
- Booking history fetches `/api/bookings/me`, displays event/quantity/total/
  timestamp/status, and hides cancellation when status is cancelled or the
  event has started.
- Cancellation uses a confirmation dialog, displays the backend message and
  restored seat count, and reloads booking history. The unused second events
  request was removed; event availability is fetched when the user returns to
  the events page.

### Admin

- Admin event screen supports create/edit/delete/add-seat dialogs and reloads
  the list after successful mutations. Backend role checks remain authoritative.
- Event list uses the upcoming-events API. Consequently, admins cannot locate
  past events in this screen to edit or delete them.
- Admin booking screen calls the protected paginated `/api/bookings/admin`
  endpoint and renders status/date/search filters and summary information.
- Frontend tests cover the admin guard and booking filter request, but do not
  exercise create/edit/delete/add-seat screen behavior.

## UI, accessibility and responsiveness

Source includes responsive CSS breakpoints at 1024px and 760px, mobile
navigation, mobile booking table layouts, visible focus styling, reduced-motion
support, semantic forms, and dialog roles. These are positive implementation
signals; they do not prove behavior at target viewport widths.

The events page was checked at 320px, 375px, 768px, 1024px, and 1280px with no
horizontal page overflow after correcting the 320px error-state layout. The
backend was unavailable during the browser check, so the events error/empty
state—not a live event list—was measured. Dialogs now trap Tab/Shift+Tab,
support Escape, and restore focus; the mobile menu exposes its expanded state
and controlled navigation region. No screen-reader or real API/database E2E
run was performed.

Current screenshots include desktop and mobile login views in
`docs/screenshots/`, plus a registration view in `screenshots/`. They cover
authentication only; no event listing, booking, cancellation or admin screens
are included, so the visual submission still lacks representative application
workflows.

## Tests and verification

Current verification results:

```text
npm test -- --reporter=dot: 17 passed (4 test files)
npm run build: passed (TypeScript + Vite)
npm run lint: passed
Responsive browser check: no horizontal overflow at 320/375/768/1024/1280px
```

`userFlows.test.tsx` covers login, registration policy, search debounce,
booking/confirmation rehydration, cancellation refresh, mobile navigation,
dialog keyboard behavior, admin route denial, and admin booking filters.
`api/index.test.ts` verifies name/venue query merging; `EventImage.test.tsx`
covers the local fallback. These remain mocked/component tests, not real
network/database integration.

`docs/TEST_REPORT.md` records 58.13% frontend line coverage (318/547) from the
current run. The dependency audit figures in that report were not rerun during
this follow-up.

## Frontend findings

1. **Admin event management is upcoming-only.** Consider a protected admin
   inventory endpoint or explicit past-event section if admins must manage
   event records after start.
2. **Frontend test coverage is still incomplete.** Admin event mutations,
   real API/database behavior, and some error/empty states need additional
   coverage.
3. **Screenshots do not satisfy a representative visual submission.** Capture
   uncropped full application screens including event discovery, booking,
   booking history and admin.
4. **Full accessibility and browser verification remain incomplete.** The
   responsive events error-state and keyboard modal behavior were checked, but
   screen-reader behavior and real data-driven browser flows were not.
5. **Remote image provenance is unverified.** Fallbacks are in place, but
   confirm asset licenses/source provenance before production.

## Overall frontend status

**Implemented, buildable and lint-clean, with focused component/API tests and
responsive error-state checks; not verified as a complete live
browser-integrated application.** See the [integration audit](INTEGRATION_AUDIT.md)
and [prioritized issues](MISSING_FEATURES.md).
