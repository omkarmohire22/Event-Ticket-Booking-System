# Frontend–Backend Integration Audit

**Audit date:** 2026-12-12  
**Scope:** Compare `frontend/src/api/index.ts` and calling pages with FastAPI routes and schemas. Automated frontend tests mock API methods; therefore “connected in source” does not mean a real browser/database E2E pass.

## Mapping matrix

| Frontend feature | Frontend function / payload | Backend endpoint / response | Backend exists | Connected in source | Tested | Status |
|---|---|---|---:|---:|---|---|
| Register | `api.register({name,email,password})` | `POST /api/auth/register`; `{message,user}` | Yes | Yes | Frontend password-policy tests; backend registration tests | Partial |
| Login | `api.login({email,password})` | `POST /api/auth/login`; token, type, expiry, user | Yes | Yes | Frontend login mocks API; backend login tests | Partial |
| Revalidate session | `api.currentUser(token)` | `GET /api/auth/me`; user object | Yes | Yes | Backend authorization tests; no real browser session test | Partial |
| Event list | `api.events(token)`; paginates `page/page_size` | `GET /api/events`; `{total,events}` | Yes | Yes | Backend list tests; frontend tests do not test event list | Partial |
| Text search | `api.searchEvents({search,...},token)` queries name and venue separately, merges by ID | `GET /api/events/search`; `{total,events}` | Yes | Yes; 300 ms debounce | Frontend debounce and API query tests; no live API run | Partial |
| Category/date/price filters | `api.searchEvents` query parameters | `GET /api/events/search` | Yes | Yes | Backend tests filters; no page-level integration test | Partial |
| Event details | Fetches all events then selects ID | `GET /api/events` paginated; no single-event endpoint | Yes | Yes, indirectly | No direct page test | Partial |
| Create event | `api.createEvent(input,token)` JSON event fields | `POST /api/events`; `EventResponse` | Yes | Yes | Backend event tests; admin page untested | Partial |
| Update event | `api.updateEvent(id,input,token)` JSON event fields | `PUT /api/events/{id}`; `EventResponse` | Yes | Yes | Backend update test; admin page untested | Partial |
| Delete event | `api.deleteEvent(id,token)` | `DELETE /api/events/{id}`; `{message}` | Yes | Yes | Backend delete tests; admin page untested | Partial |
| Add seats | `api.addSeats(id,seats,token)`; `{seats}` | `POST /api/events/{id}/add-seats`; `{message,event}` | Yes | Yes | Backend test; admin page untested | Partial |
| Book tickets | `api.book(id,tickets,token)`; `{tickets}` | `POST /api/events/{id}/book`; `BookingResponse` | Yes | Yes | Backend booking tests; UI booking test mocks API | Partial |
| Booking history | `api.bookings(token)` | `GET /api/bookings/me`; array of `BookingResponse` | Yes | Yes | Frontend cancellation and confirmation rehydration mocks; backend scope test | Partial |
| Cancel booking | `api.cancelBooking(id,token)` | `POST /api/bookings/{id}/cancel`; `BookingCancelResponse` | Yes | Yes | Frontend cancellation flow mocks; backend cancellation tests | Partial |
| Admin booking list | `api.adminBookings(filters,token)` | `GET /api/bookings/admin`; paginated result and summary | Yes | Yes | Backend tests; frontend filter test mocks API | Partial |

`Partial` in this table means endpoint and source mapping are present, but
browser-level end-to-end communication has not been demonstrated. It is not a
claim that every call is broken.

## Request and response details

- The API client attaches `Authorization: Bearer <token>` when given a token.
- JSON request bodies set `Content-Type: application/json`.
- Server error JSON `detail` strings and validation arrays are converted into
  `ApiError` messages.
- Fetch/network failures become an `ApiError` with status `0`.
- All tested endpoint paths match the FastAPI router paths and the `/api`
  prefix.
- Event list/search response shape is `{total,events}` and is parsed with
  `response.events`; bookings returns an array and is normalized by `unwrapList`.
- Event CRUD and booking payload fields match backend schemas.

## Contract alignment and remaining risks

- Frontend types now include login `token_type`/`expires_in`, the cancellation
  response (`message`, `booking_id`, `status`, `tickets_restored`), the
  add-seats envelope (`message`, `event`), and the delete message.
- Cancellation uses the response message and restored-seat count; the
  unnecessary follow-up event-list request was removed.
- Generic TypeScript `request<T>` still casts parsed JSON without runtime
  schema validation; malformed or changed response shapes may fail later in
  rendering.
- Event details still finds an event by fetching all upcoming pages because
  the backend has no single-event endpoint. Past events are not returned by
  the public upcoming-events API.

## Authentication and CORS

The client sends Bearer tokens to authenticated routes. `AuthContext` persists
the token and user in `localStorage` and revalidates the token with `/auth/me`.
The backend reloads the user and enforces roles from database state. CORS is
configured through backend settings; the existing test report records a
successful local-origin preflight, but it was not rerun here.

Storing bearer tokens in `localStorage` means any successful same-origin XSS
could read them. Do not treat frontend route guards as authorization; backend
guards are correctly present.

## Data refresh and user feedback

- Event mutations call `loadEvents()` after successful create/update/delete/
  seat addition.
- Booking success displays API-returned booking information on a confirmation
  route.
- Cancellation refreshes the booking history and preserves the cancelled
  booking record.
- Errors from API calls are rendered in page-level alert banners or the booking
  dialog.
- The client prevents duplicate booking submission while a request is pending.

## Verification level

Frontend suite: **17 passed across four test files**; production build and
ESLint passed. The browser check measured the events error/empty layout at
320px, 375px, 768px, 1024px, and 1280px with no horizontal page overflow. The
backend was unavailable, so user-flow tests still mock APIs and do not prove
live browser/database integration. Earlier backend and PostgreSQL results are
recorded in `docs/TEST_REPORT.md` and were not rerun for this frontend change.

No complete browser session was run through login → event search → booking →
cancellation or admin CRUD. Do not label these integrations “E2E verified”
until a browser run against a dedicated test database records actual requests
and resulting database state.

See the [frontend audit](FRONTEND_AUDIT.md) and [priority action list](MISSING_FEATURES.md).
