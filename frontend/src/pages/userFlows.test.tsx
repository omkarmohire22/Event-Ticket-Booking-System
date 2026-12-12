import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import { api, type AdminBookingPage, type Booking, type Event, type User } from "../api";
import { AdminRoute } from "../routes/AdminRoute";
import type { AuthState } from "../types/auth";
import { LoginPage } from "./auth/LoginPage";
import { BookingConfirmationPage } from "./bookings/BookingConfirmationPage";
import { BookingsPage } from "./bookings/BookingsPage";
import { EventDetailsPage } from "./events/EventDetailsPage";
import { AdminBookingsPage } from "./admin/AdminBookingsPage";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const user: User = {
  id: 1,
  name: "Alex User",
  email: "alex@example.com",
  role: "USER",
};

const admin: User = {
  id: 2,
  name: "Alex Admin",
  email: "admin@example.com",
  role: "ADMIN",
};

const userAuth: AuthState = { token: "user-token", user };
const adminAuth: AuthState = { token: "admin-token", user: admin };

const event: Event = {
  id: 7,
  event_code: "TECH2027",
  name: "Global Tech Summit",
  venue: "Mumbai",
  category: "technology",
  date_time: "2027-10-10T12:00:00Z",
  ticket_price: 1250,
  total_seats: 3,
  available_seats: 3,
};

function CurrentPath() {
  return <output data-testid="current-path">{useLocation().pathname}</output>;
}

describe("user-facing flows", () => {
  it("logs in a user and routes to events", async () => {
    const setAuth = vi.fn();
    vi.spyOn(api, "login").mockResolvedValue({
      access_token: "user-token",
      user,
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route
            path="/login"
            element={<LoginPage auth={null} setAuth={setAuth} />}
          />
          <Route path="/events" element={<h1>Events</h1>} />
        </Routes>
        <CurrentPath />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/Password/), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "Events" })).toBeVisible();
    expect(api.login).toHaveBeenCalledWith({
      email: user.email,
      password: "SafePassword1!",
    });
    expect(setAuth).toHaveBeenCalledWith({ token: "user-token", user });
    expect(screen.getByTestId("current-path")).toHaveTextContent("/events");
  });

  it("books tickets and displays the confirmation", async () => {
    const booking: Booking = {
      id: 31,
      event_id: event.id,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 2,
      total_price: 2500,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
    };
    vi.spyOn(api, "events").mockResolvedValue([event]);
    vi.spyOn(api, "book").mockResolvedValue(booking);

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
          <Route
            path="/booking-confirmation"
            element={<BookingConfirmationPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Book tickets" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(
      await screen.findByRole("heading", { name: "Booking confirmed!" }),
    ).toBeVisible();
    expect(api.book).toHaveBeenCalledWith(event.id, 2, userAuth.token);
    expect(screen.getByText("#BK-31")).toBeVisible();
  });

  it("confirms cancellation and refreshes the booking list", async () => {
    const confirmed: Booking = {
      id: 41,
      event_id: event.id,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 1,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
    };
    const cancelled = { ...confirmed, status: "CANCELLED" };
    vi.spyOn(api, "bookings")
      .mockResolvedValueOnce([confirmed])
      .mockResolvedValueOnce([cancelled]);
    vi.spyOn(api, "cancelBooking").mockResolvedValue(cancelled);
    vi.spyOn(api, "events").mockResolvedValue([]);

    render(
      <MemoryRouter>
        <BookingsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("alertdialog")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("CANCELLED")).toBeVisible();
    expect(api.cancelBooking).toHaveBeenCalledWith(confirmed.id, userAuth.token);
    expect(api.bookings).toHaveBeenCalledTimes(2);
    expect(api.events).toHaveBeenCalledWith(userAuth.token);
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });
});

describe("administrator access", () => {
  it("does not render admin routes for a regular user", async () => {
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute auth={userAuth}>
                <h1>Admin inventory</h1>
              </AdminRoute>
            }
          />
          <Route path="/forbidden" element={<h1>Forbidden</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "Forbidden" })).toBeVisible();
    expect(screen.queryByText("Admin inventory")).not.toBeInTheDocument();
  });

  it("loads admin bookings and applies the selected filters", async () => {
    const page: AdminBookingPage = {
      total: 1,
      page: 1,
      page_size: 10,
      bookings: [
        {
          id: 51,
          user_id: user.id,
          customer_name: user.name,
          customer_email: user.email,
          event_id: event.id,
          event_name: event.name,
          event_code: event.event_code,
          event_date_time: event.date_time,
          venue: event.venue,
          tickets: 1,
          ticket_price_at_booking: 1250,
          total_price: 1250,
          status: "CANCELLED",
          booked_at: "2026-12-12T06:00:00Z",
        },
      ],
      summary: {
        total_bookings: 1,
        confirmed_bookings: 0,
        cancelled_bookings: 1,
        confirmed_booking_value: 0,
      },
    };
    vi.spyOn(api, "adminBookings").mockResolvedValue(page);

    render(
      <MemoryRouter>
        <AdminBookingsPage auth={adminAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByText(user.email)).toBeVisible();
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "Global" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "CANCELLED" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      expect(api.adminBookings).toHaveBeenLastCalledWith(
        {
          page: 1,
          page_size: 10,
          search: "Global",
          status: "CANCELLED",
        },
        adminAuth.token,
      );
    });
  });
});
