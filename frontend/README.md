# TicketNest frontend

TicketNest is a React single-page application built with Vite, TypeScript, and Tailwind CSS.
Event and booking prices use the shared `formatCurrency` utility with the `en-IN` locale
and INR. Booking totals remain authoritative in the backend's Decimal-based calculations.

## Run locally

```bash
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the FastAPI server URL if it is not `http://localhost:8000`.

## API integration

Authentication uses `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me`.
The events and personal bookings screens use `/api/events` and `/api/bookings/me`.
The admin bookings screen uses the role-protected `/api/bookings/admin` endpoint for
paginated, filterable booking records and confirmed booking value.
