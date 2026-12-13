import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Link,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useState } from "react";

import {
  api,
  ApiError,
  type AdminBookingPage,
  type Booking,
  type Event,
  type User,
} from "../api";
import { Header } from "../components/layout/Header";
import { AdminRoute } from "../routes/AdminRoute";
import type { AuthState } from "../types/auth";
import { LoginPage } from "./auth/LoginPage";
import { RegisterPage } from "./auth/RegisterPage";
import { AdminEventsPage } from "./admin/AdminEventsPage";
import { BookingConfirmationPage } from "./bookings/BookingConfirmationPage";
import { BookingsPage } from "./bookings/BookingsPage";
import { EventDetailsPage } from "./events/EventDetailsPage";
import { EventsPage } from "./events/EventsPage";
import { AdminBookingsPage } from "./admin/AdminBookingsPage";
import { ToastProvider } from "../context/ToastContext";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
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

function CurrentLocation() {
  const location = useLocation();
  return (
    <output data-testid="current-location">
      {location.pathname}
      {location.search}
    </output>
  );
}

function AdminEventsTestPage() {
  return (
    <ToastProvider>
      <MemoryRouter>
        <AdminEventsPage auth={adminAuth} />
      </MemoryRouter>
    </ToastProvider>
  );
}

function LoginStateTestPage() {
  const [auth, setAuth] = useState<AuthState>(null);

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={<LoginPage auth={auth} setAuth={setAuth} />}
        />
        <Route path="/events" element={<h1>Events</h1>} />
        <Route path="/admin" element={<h1>Admin dashboard</h1>} />
      </Routes>
      <CurrentPath />
    </>
  );
}

function BrowserBackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back
    </button>
  );
}

function BookingsTestPage() {
  return (
    <ToastProvider>
      <MemoryRouter>
        <BookingsPage auth={userAuth} />
      </MemoryRouter>
    </ToastProvider>
  );
}

describe("user-facing flows", () => {
  it("explains that guests must sign in before event inventory can load", async () => {
    const events = vi.spyOn(api, "events");
    const eventLookup = vi.spyOn(api, "event");

    render(
      <MemoryRouter>
        <EventsPage auth={null} />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Sign in to browse events" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Log in to explore events" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(events).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    cleanup();
    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={null} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "Sign in to view event details",
      }),
    ).toBeVisible();
    expect(eventLookup).not.toHaveBeenCalled();
  });

  it("does not present an event-loading error as a successful empty state", async () => {
    vi.spyOn(api, "events").mockRejectedValue(
      new ApiError("Events are unavailable", 503),
    );

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Events are unavailable",
    );
    expect(
      screen.queryByRole("heading", { name: "No upcoming events" }),
    ).not.toBeInTheDocument();
  });

  it("validates login on blur and exposes credential autocomplete and visibility", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route
            path="/login"
            element={
              <LoginPage
                auth={null}
                setAuth={vi.fn()}
                sessionExpired
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const email = screen.getByLabelText(/Email address/);
    const password = screen.getByLabelText(/Password/);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your session expired. Please log in again.",
    );
    expect(email).toHaveAttribute("autocomplete", "email");
    expect(password).toHaveAttribute("autocomplete", "current-password");
    fireEvent.change(email, { target: { value: "invalid" } });
    fireEvent.blur(email);
    expect(await screen.findByText("Enter a valid email address.")).toBeVisible();
    fireEvent.change(email, { target: { value: "alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");

    const form = screen.getByRole("button", { name: "Log in" }).closest("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);
    expect(password).toHaveFocus();
  });

  it("logs in a user and routes to events", async () => {
    const setAuth = vi.fn();
    vi.spyOn(api, "login").mockResolvedValue({
      access_token: "user-token",
      token_type: "bearer",
      expires_in: 3600,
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

  it("routes an administrator to the admin dashboard after login", async () => {
    vi.spyOn(api, "login").mockResolvedValue({
      access_token: "admin-token",
      token_type: "bearer",
      expires_in: 3600,
      user: admin,
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <LoginStateTestPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: admin.email },
    });
    fireEvent.change(screen.getByLabelText(/Password/), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeVisible();
    expect(screen.getByTestId("current-path")).toHaveTextContent("/admin");
  });

  it("shows a login API error and does not set auth", async () => {
    const setAuth = vi.fn();
    vi.spyOn(api, "login").mockRejectedValue(
      new Error("Invalid email or password"),
    );

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route
            path="/login"
            element={<LoginPage auth={null} setAuth={setAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/Password/), {
      target: { value: "incorrect" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(setAuth).not.toHaveBeenCalled();
  });

  it("rejects an invalid login email before calling the API", async () => {
    const login = vi.spyOn(api, "login");
    const setAuth = vi.fn();

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route
            path="/login"
            element={<LoginPage auth={null} setAuth={setAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: "not-an-email" },
    });
    fireEvent.change(screen.getByLabelText(/Password/), {
      target: { value: "password" },
    });
    const form = screen.getByRole("button", { name: "Log in" }).closest("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    );
    expect(login).not.toHaveBeenCalled();
  });

  it("books tickets and displays the confirmation", async () => {
    const booking: Booking = {
      id: 31,
      user_id: user.id,
      event_id: event.id,
      ticket_price_at_booking: 1250,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 2,
      total_price: 2500,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
    };
    vi.spyOn(api, "event").mockResolvedValue(event);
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
            element={<BookingConfirmationPage auth={userAuth} />}
          />
        </Routes>
        <CurrentLocation />
      </MemoryRouter>,
    );

    const bookButton = await screen.findByRole("button", {
      name: "Book tickets",
    });
    expect(await screen.findByText(/Starts in \d+ days/)).toBeVisible();
    bookButton.focus();
    fireEvent.click(bookButton);
    const bookingDialog = screen.getByRole("dialog", { name: "Book tickets" });
    expect(bookingDialog.contains(document.activeElement)).toBe(true);
    const closeDialogButton = screen.getByRole("button", { name: "Close" });
    expect(closeDialogButton).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("button", { name: "Confirm booking" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeDialogButton).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Book tickets" })).toBeNull();
    expect(screen.getByRole("button", { name: "Book tickets" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Book tickets" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    const confirmationHeading = await screen.findByRole("heading", {
      name: "Booking confirmed!",
    });
    expect(confirmationHeading).toBeVisible();
    await waitFor(() => expect(confirmationHeading).toHaveFocus());
    expect(api.book).toHaveBeenCalledWith(
      event.id,
      2,
      userAuth.token,
      expect.any(String),
    );
    expect(screen.getByText("#BK-31")).toBeVisible();
    expect(screen.getByText(event.venue)).toBeVisible();
    expect(screen.getByText("Price per ticket")).toBeVisible();
    expect(screen.getByText("₹1,250.00")).toBeVisible();
    expect(screen.getByRole("button", { name: "Print confirmation" })).toBeVisible();
    expect(screen.getByTestId("current-location")).toHaveTextContent(
      "/booking-confirmation?bookingId=31",
    );
    expect(screen.getByRole("link", { name: "View my bookings" })).toHaveAttribute(
      "href",
      "/bookings",
    );
  });

  it("renders saved event description, organizer, policies, and banner", async () => {
    vi.spyOn(api, "event").mockResolvedValue({
      ...event,
      description: "A two-day technology conference.",
      banner_image_url: "https://example.com/summit.jpg",
      organizer_name: "Tech Events Ltd.",
      organizer_contact: "events@example.com",
      policies: "No outside food.",
    });

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("A two-day technology conference.")).toBeVisible();
    expect(screen.getByText("Tech Events Ltd.")).toBeVisible();
    expect(screen.getByRole("link", { name: "events@example.com" })).toHaveAttribute(
      "href",
      "mailto:events@example.com",
    );
    expect(screen.getByText("No outside food.")).toBeVisible();
    expect(screen.getByRole("img", { name: `${event.name} stage` })).toHaveAttribute(
      "src",
      "https://example.com/summit.jpg",
    );
  });

  it("disables booking for sold-out and already-started events with a reason", async () => {
    const soldOutEvent = { ...event, available_seats: 0 };
    const startedEvent = {
      ...event,
      id: event.id + 1,
      date_time: "2020-01-01T12:00:00Z",
    };
    vi.spyOn(api, "events").mockResolvedValue([soldOutEvent, startedEvent]);

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
        <CurrentLocation />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();

    cleanup();
    vi.spyOn(api, "event").mockResolvedValueOnce(soldOutEvent);
    render(
      <MemoryRouter initialEntries={[`/events/${soldOutEvent.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const soldOutButton = await screen.findByRole("button", {
      name: "Sold out",
    });
    expect(soldOutButton).toBeDisabled();
    expect(soldOutButton).toHaveAttribute(
      "title",
      "Sold out: no seats are available.",
    );

    cleanup();
    vi.spyOn(api, "event").mockResolvedValueOnce(startedEvent);
    render(
      <MemoryRouter initialEntries={[`/events/${startedEvent.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const startedButton = await screen.findByRole("button", {
      name: "Started",
    });
    expect(startedButton).toBeDisabled();
    expect(startedButton).toHaveAttribute(
      "title",
      "Booking is closed because this event has started.",
    );
  });

  it("disables booking when an event starts without reloading the detail page", async () => {
    vi.useFakeTimers();
    const startsAt = Date.now() + 60_000;
    vi.spyOn(api, "event").mockResolvedValue({
      ...event,
      date_time: new Date(startsAt).toISOString(),
    });

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole("button", { name: "Book tickets" })).toBeEnabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();
  });

  it("rechecks booking eligibility when the page regains focus", async () => {
    vi.useFakeTimers();
    const startsAt = Date.now() + 60_000;
    vi.spyOn(api, "event").mockResolvedValue({
      ...event,
      date_time: new Date(startsAt).toISOString(),
    });

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    vi.setSystemTime(startsAt + 1);
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();
  });

  it("disables an event-card booking button when the event starts", async () => {
    vi.useFakeTimers();
    const startsAt = Date.now() + 60_000;
    vi.spyOn(api, "events").mockResolvedValue([
      { ...event, date_time: new Date(startsAt).toISOString() },
    ]);

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole("button", { name: "Book" })).toBeEnabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();
  });

  it("prevents a second submit while a booking request is pending", async () => {
    vi.spyOn(api, "event").mockResolvedValue(event);
    const book = vi
      .spyOn(api, "book")
      .mockReturnValue(new Promise<Booking>(() => {}));

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Book tickets" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
    const pendingButton = await screen.findByRole("button", {
      name: "Booking...",
    });
    expect(pendingButton).toBeDisabled();
    fireEvent.click(pendingButton);
    expect(book).toHaveBeenCalledTimes(1);
  });

  it("clamps ticket quantity and recalculates the total price", async () => {
    vi.spyOn(api, "event").mockResolvedValue(event);

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Book tickets" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Decrease quantity" }));
    expect(screen.getByText("Total amount").parentElement).toHaveTextContent(
      "₹1,250.00",
    );

    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));

    expect(screen.getByText("Only 3 seats left for this event")).toBeVisible();
    expect(screen.getByText("Total amount").parentElement).toHaveTextContent(
      "₹3,750.00",
    );
    expect(screen.getByRole("button", { name: "Confirm booking" })).toBeEnabled();
  });

  it("shows a stale-seat conflict and refreshes available seats", async () => {
    vi.spyOn(api, "event")
      .mockResolvedValueOnce(event)
      .mockResolvedValueOnce({ ...event, available_seats: 1 });
    vi.spyOn(api, "book").mockRejectedValue(
      new ApiError("Only 1 seat is available", 409),
    );

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Book tickets" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByText("Only 1 seat is available")).toBeVisible();
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getByText("1 seat left")).toBeVisible();
    expect(screen.getByText("Only 1 seat left for this event")).toBeVisible();
    expect(screen.getByRole("button", { name: "Confirm booking" })).toBeDisabled();
    expect(api.event).toHaveBeenCalledTimes(2);
  });

  it("reuses a booking idempotency key when retrying after an uncertain error", async () => {
    const booking: Booking = {
      id: 33,
      user_id: user.id,
      event_id: event.id,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 1,
      ticket_price_at_booking: 1250,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
    };
    vi.spyOn(api, "event").mockResolvedValue(event);
    const book = vi
      .spyOn(api, "book")
      .mockRejectedValueOnce(new ApiError("Connection interrupted", 0))
      .mockResolvedValueOnce(booking);

    render(
      <MemoryRouter initialEntries={[`/events/${event.id}`]}>
        <Routes>
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
          <Route
            path="/booking-confirmation"
            element={<BookingConfirmationPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Book tickets" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
    expect(await screen.findByText("Connection interrupted")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(
      await screen.findByRole("heading", { name: "Booking confirmed!" }),
    ).toBeVisible();
    expect(book).toHaveBeenCalledTimes(2);
    expect(book.mock.calls[0][3]).toBeTruthy();
    expect(book.mock.calls[1][3]).toBe(book.mock.calls[0][3]);
  });

  it("rehydrates a booking confirmation after a direct visit or refresh", async () => {
    const booking: Booking = {
      id: 32,
      user_id: user.id,
      event_id: event.id,
      ticket_price_at_booking: 1250,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 1,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
    };
    vi.spyOn(api, "bookings").mockResolvedValue([booking]);

    render(
      <MemoryRouter initialEntries={["/booking-confirmation?bookingId=32"]}>
        <Routes>
          <Route
            path="/booking-confirmation"
            element={<BookingConfirmationPage auth={userAuth} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Booking confirmed!" }),
    ).toBeVisible();
    expect(screen.getByText("#BK-32")).toBeVisible();
    expect(api.bookings).toHaveBeenCalledWith(userAuth.token);
  });

  it("debounces event search and sends the submitted term to the API", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 1, events: [event] });

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
        <CurrentLocation />
      </MemoryRouter>,
    );

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.change(
      screen.getByPlaceholderText("Search event name..."),
      { target: { value: "Mumbai" } },
    );
    expect(searchEvents).not.toHaveBeenCalled();

    await waitFor(
      () =>
        expect(searchEvents).toHaveBeenCalledWith(
          expect.objectContaining({ name: "Mumbai" }),
          userAuth.token,
        ),
      { timeout: 1500 },
    );
    expect(screen.getByTestId("current-location")).toHaveTextContent(
      "name=Mumbai",
    );
  });

  it("sends each event filter independently to the search API", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 1, events: [event] });

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
        <CurrentLocation />
      </MemoryRouter>,
    );

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.change(
      screen.getByPlaceholderText("Search event name..."),
      { target: { value: "Tech Summit" } },
    );
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Mumbai Arena" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Conference" }));
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2027-10-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2027-10-31" },
    });
    fireEvent.change(screen.getByLabelText("Min price (₹)"), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText("Max price (₹)"), {
      target: { value: "2000" },
    });

    await waitFor(
      () =>
        expect(searchEvents).toHaveBeenLastCalledWith(
          {
            name: "Tech Summit",
            venue: "Mumbai Arena",
            category: "Conference",
            start_date: "2027-10-01",
            end_date: "2027-10-31",
            min_price: 500,
            max_price: 2000,
          },
          userAuth.token,
        ),
      { timeout: 1500 },
    );
    expect(screen.getByTestId("current-location")).toHaveTextContent(
      "name=Tech+Summit",
    );
    expect(screen.getByTestId("current-location")).toHaveTextContent(
      "venue=Mumbai+Arena",
    );
    expect(screen.getByTestId("current-location")).toHaveTextContent(
      "category=Conference",
    );
  });

  it("hydrates shared filters from the URL and offers clear actions for empty results", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 0, events: [] });

    render(
      <MemoryRouter
        initialEntries={[
          "/events?name=Tech&venue=Mumbai&category=Conference&start_date=2027-10-01&end_date=2027-10-31&min_price=100&max_price=500",
        ]}
      >
        <EventsPage auth={userAuth} />
        <CurrentLocation />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "No matching events" })).toBeVisible();
    expect(screen.getByLabelText("Event name")).toHaveValue("Tech");
    expect(screen.getByLabelText("Venue")).toHaveValue("Mumbai");
    expect(screen.getByLabelText("From")).toHaveValue("2027-10-01");
    expect(screen.getByLabelText("To")).toHaveValue("2027-10-31");
    expect(screen.getByLabelText("Min price (₹)")).toHaveValue(100);
    expect(screen.getByLabelText("Max price (₹)")).toHaveValue(500);
    expect(searchEvents).toHaveBeenCalledWith(
      {
        name: "Tech",
        venue: "Mumbai",
        category: "Conference",
        start_date: "2027-10-01",
        end_date: "2027-10-31",
        min_price: 100,
        max_price: 500,
      },
      userAuth.token,
    );
    expect(screen.getByRole("button", { name: "Remove event name filter" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Remove category filter" })).toBeVisible();
    expect(screen.getByText("Upcoming events").parentElement).toHaveTextContent(
      "0 events",
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove category filter" }));
    expect(await screen.findByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("current-location")).not.toHaveTextContent(
      "category=Conference",
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(await screen.findByText(event.name)).toBeVisible();
    expect(screen.getByTestId("current-location")).toHaveTextContent("/events");
    expect(screen.getByLabelText("Event name")).toHaveValue("");
    expect(screen.getByLabelText("Venue")).toHaveValue("");
  });

  it("restores event filters when navigating back in browser history", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 0, events: [] });

    render(
      <MemoryRouter
        initialEntries={["/events?name=Tech", "/events?name=Music"]}
        initialIndex={1}
      >
        <EventsPage auth={userAuth} />
        <BrowserBackButton />
      </MemoryRouter>,
    );

    expect(await screen.findByLabelText("Event name")).toHaveValue("Music");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Event name")).toHaveValue("Tech"),
    );
    expect(searchEvents).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Tech" }),
      userAuth.token,
    );
  });

  it("announces loading skeletons and retries event loading after an error", async () => {
    vi.spyOn(api, "events")
      .mockRejectedValueOnce(new Error("Backend unavailable"))
      .mockResolvedValueOnce([event]);

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("status", { name: "Loading events" })).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Backend unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(event.name)).toBeVisible();
    await waitFor(() =>
      expect(document.querySelector(".event-grid-enter")).not.toBeNull(),
    );
    expect(api.events).toHaveBeenCalledTimes(2);
  });

  it("labels events with few seats remaining", async () => {
    vi.spyOn(api, "events").mockResolvedValue([
      { ...event, available_seats: 2 },
    ]);

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Few seats left/)).toBeVisible();
  });

  it("rejects a price range where the minimum exceeds the maximum", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 1, events: [event] });

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.change(screen.getByLabelText("Max price (₹)"), {
      target: { value: "100" },
    });
    await waitFor(() => expect(searchEvents).toHaveBeenCalled());
    searchEvents.mockClear();

    fireEvent.change(screen.getByLabelText("Min price (₹)"), {
      target: { value: "300" },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Minimum price cannot exceed maximum price.",
    );
    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("rejects a date range where the end precedes the start", async () => {
    vi.spyOn(api, "events").mockResolvedValue([event]);
    const searchEvents = vi
      .spyOn(api, "searchEvents")
      .mockResolvedValue({ total: 1, events: [event] });

    render(
      <MemoryRouter>
        <EventsPage auth={userAuth} />
      </MemoryRouter>,
    );

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2027-10-20" },
    });
    await waitFor(() => expect(searchEvents).toHaveBeenCalled());
    searchEvents.mockClear();

    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2027-10-01" },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "End date cannot be before start date.",
    );
    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("confirms cancellation and refreshes the booking list", async () => {
    const confirmed: Booking = {
      id: 41,
      user_id: user.id,
      event_id: event.id,
      ticket_price_at_booking: 1250,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
      tickets: 1,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
    };
    const cancelled = { ...confirmed, status: "CANCELLED" };
    vi.spyOn(api, "bookings")
      .mockResolvedValueOnce([confirmed])
      .mockResolvedValueOnce([cancelled]);
    const events = vi.spyOn(api, "events").mockResolvedValue([]);
    vi.spyOn(api, "cancelBooking").mockResolvedValue({
      message: "Booking cancelled successfully",
      booking_id: confirmed.id,
      status: "CANCELLED",
      tickets_restored: 1,
    });

    render(<BookingsTestPage />);

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("alertdialog")).toBeVisible();
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "1 seat will be returned to event inventory",
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("CANCELLED")).toBeVisible();
    expect(api.cancelBooking).toHaveBeenCalledWith(confirmed.id, userAuth.token);
    expect(api.bookings).toHaveBeenCalledTimes(2);
    expect(events).not.toHaveBeenCalled();
    expect(
      screen.getByText("Booking cancelled successfully 1 seat returned to the event inventory."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("filters My Bookings with status tabs and displays tab counts", async () => {
    const confirmed: Booking = {
      id: 45,
      user_id: user.id,
      event_id: event.id,
      tickets: 1,
      ticket_price_at_booking: 1250,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
      event_name: "Upcoming booking",
      event_date_time: "2027-10-10T12:00:00Z",
      venue: event.venue,
    };
    const past = {
      ...confirmed,
      id: 46,
      event_name: "Past booking",
      event_date_time: "2020-01-01T12:00:00Z",
    };
    const cancelled = {
      ...confirmed,
      id: 47,
      status: "CANCELLED",
      event_name: "Cancelled booking",
    };
    vi.spyOn(api, "bookings").mockResolvedValue([confirmed, past, cancelled]);

    render(<BookingsTestPage />);

    expect(await screen.findByText("Upcoming booking")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Upcoming (1)" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Past (1)" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Cancelled (1)" })).toBeVisible();
    expect(screen.queryByText("Past booking")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Past (1)" }));
    expect(await screen.findByText("Past booking")).toBeVisible();
    expect(screen.getByText("Event has started")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Cancelled (1)" }));
    expect(await screen.findByText("Cancelled booking")).toBeVisible();
    expect(screen.getByText("Already cancelled")).toBeVisible();
  });

  it("searches bookings by BK reference and filters by booking status", async () => {
    const confirmed: Booking = {
      id: 145,
      user_id: user.id,
      event_id: event.id,
      tickets: 1,
      ticket_price_at_booking: 1250,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
      event_name: "Searchable booking",
      event_date_time: "2027-10-10T12:00:00Z",
      venue: event.venue,
    };
    const cancelled = {
      ...confirmed,
      id: 146,
      status: "CANCELLED",
      event_name: "Cancelled booking",
    };
    vi.spyOn(api, "bookings").mockResolvedValue([confirmed, cancelled]);

    render(<BookingsTestPage />);

    expect(await screen.findByText("Searchable booking")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Search by booking ID"), {
      target: { value: "BK-146" },
    });
    expect(await screen.findByText("Cancelled booking")).toBeVisible();
    expect(screen.queryByText("Searchable booking")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filter by booking status"), {
      target: { value: "CONFIRMED" },
    });
    expect(screen.getByText("No bookings match these filters.")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Search by booking ID"), {
      target: { value: "" },
    });
    expect(screen.getByText("Searchable booking")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Filter by booking status"), {
      target: { value: "CANCELLED" },
    });
    expect(screen.getByText("Cancelled booking")).toBeVisible();
  });

  it("offers a direct way to browse when there are no bookings", async () => {
    vi.spyOn(api, "bookings").mockResolvedValue([]);

    render(<BookingsTestPage />);

    expect(await screen.findByRole("heading", { name: "No bookings yet" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Browse events" })).toHaveAttribute(
      "href",
      "/events",
    );
  });

  it("allows cancellation only for confirmed bookings whose event has not started", async () => {
    const confirmed: Booking = {
      id: 51,
      user_id: user.id,
      event_id: event.id,
      tickets: 1,
      ticket_price_at_booking: 1250,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
      event_name: "Upcoming confirmed event",
      event_date_time: "2027-10-10T12:00:00Z",
      venue: event.venue,
    };
    const cancelled: Booking = {
      ...confirmed,
      id: 52,
      status: "CANCELLED",
      event_name: "Cancelled event",
    };
    const past: Booking = {
      ...confirmed,
      id: 53,
      event_name: "Past confirmed event",
      event_date_time: "2020-01-01T12:00:00Z",
    };
    vi.spyOn(api, "bookings").mockResolvedValue([confirmed, cancelled, past]);

    render(<BookingsTestPage />);

    expect(await screen.findByText("Upcoming confirmed event")).toBeVisible();
    const cancelButtons = screen.getAllByRole("button", { name: "Cancel" });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(screen.getByRole("tab", { name: "Cancelled (1)" }));
    expect(screen.getByText("CANCELLED")).toBeVisible();
    expect(screen.getByText("Already cancelled")).toBeVisible();

    fireEvent.click(screen.getByRole("tab", { name: "Past (1)" }));
    expect(screen.getByText("Event has started")).toBeVisible();
  });

  it("removes cancellation eligibility when an event starts without reloading", async () => {
    vi.useFakeTimers();
    const startsAt = Date.now() + 60_000;
    vi.spyOn(api, "bookings").mockResolvedValue([
      {
        id: 54,
        user_id: user.id,
        event_id: event.id,
        tickets: 1,
        ticket_price_at_booking: 1250,
        total_price: 1250,
        status: "CONFIRMED",
        booked_at: "2026-12-12T06:00:00Z",
        updated_at: null,
        event_name: "Soon-to-start event",
        event_date_time: new Date(startsAt).toISOString(),
        venue: event.venue,
      },
    ]);

    render(<BookingsTestPage />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole("button", { name: "Cancel" })).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Past (1)" }));
    expect(screen.getByText("Event has started")).toBeVisible();
  });

  it("prevents a second cancellation while the first request is pending", async () => {
    const confirmed: Booking = {
      id: 61,
      user_id: user.id,
      event_id: event.id,
      tickets: 1,
      ticket_price_at_booking: 1250,
      total_price: 1250,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
    };
    vi.spyOn(api, "bookings").mockResolvedValue([confirmed]);
    const cancelBooking = vi
      .spyOn(api, "cancelBooking")
      .mockImplementation(
        async () =>
          await new Promise((resolve) => {
            window.setTimeout(
              () =>
                resolve({
                  message: "Booking cancelled successfully",
                  booking_id: confirmed.id,
                  status: "CANCELLED",
                  tickets_restored: 1,
                }),
              100,
            );
          }),
      );

    render(<BookingsTestPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect(await screen.findByRole("button", { name: "Cancelling..." })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelling..." }));

    expect(cancelBooking).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText(
        "Booking cancelled successfully 1 seat returned to the event inventory.",
      ),
    ).toBeVisible();
    expect(cancelBooking).toHaveBeenCalledTimes(1);
  });

  it("shows seats decrease after booking and restore after cancellation", async () => {
    let availableSeats = event.available_seats;
    const booking: Booking = {
      id: 71,
      user_id: user.id,
      event_id: event.id,
      tickets: 2,
      ticket_price_at_booking: 1250,
      total_price: 2500,
      status: "CONFIRMED",
      booked_at: "2026-12-12T06:00:00Z",
      updated_at: null,
      event_name: event.name,
      event_date_time: event.date_time,
      venue: event.venue,
    };
    vi.spyOn(api, "event").mockImplementation(async () => ({
      ...event,
      available_seats: availableSeats,
    }));
    vi.spyOn(api, "events").mockImplementation(async () => [
      { ...event, available_seats: availableSeats },
    ]);
    vi.spyOn(api, "book").mockImplementation(async () => {
      availableSeats -= booking.tickets;
      return booking;
    });
    vi.spyOn(api, "bookings")
      .mockResolvedValueOnce([booking])
      .mockResolvedValueOnce([{ ...booking, status: "CANCELLED" }]);
    vi.spyOn(api, "cancelBooking").mockImplementation(async () => {
      availableSeats += booking.tickets;
      return {
        message: "Booking cancelled successfully",
        booking_id: booking.id,
        status: "CANCELLED",
        tickets_restored: booking.tickets,
      };
    });

    render(
      <ToastProvider>
      <MemoryRouter initialEntries={["/events"]}>
        <Routes>
          <Route
            path="/events"
            element={
              <>
                <Link to="/bookings">Return to bookings</Link>
                <EventsPage auth={userAuth} />
              </>
            }
          />
          <Route
            path="/events/:eventId"
            element={<EventDetailsPage auth={userAuth} />}
          />
          <Route
            path="/booking-confirmation"
            element={<BookingConfirmationPage auth={userAuth} />}
          />
          <Route
            path="/bookings"
            element={
              <>
                <Link to="/events">Return to Events</Link>
                <BookingsPage auth={userAuth} />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
      </ToastProvider>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /^Book$/ }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Book tickets" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(
      await screen.findByRole("heading", { name: "Booking confirmed!" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "Browse more events" }));
    expect(await screen.findByText(/Few seats left/)).toHaveTextContent("1 seat");

    fireEvent.click(screen.getByRole("link", { name: "Return to bookings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));

    expect(
      await screen.findByText(
        "Booking cancelled successfully 2 seats returned to the event inventory.",
      ),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "Return to Events" }));
    expect(await screen.findByText(/Few seats left/)).toHaveTextContent(
      "3 seats",
    );
  });
});

describe("registration validation", () => {
  it("shows a live password checklist and toggles password visibility", async () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveAttribute("autocomplete", "new-password");
    expect(
      screen.getByRole("list", { name: "Password requirements" }),
    ).toBeVisible();
    expect(
      screen.getByLabelText("No more than 128 characters: not met"),
    ).toBeVisible();
    fireEvent.change(password, { target: { value: "pass" } });
    expect(
      screen.getByLabelText("At least 8 characters: not met"),
    ).toBeVisible();
    expect(
      screen.getByLabelText("One uppercase letter: not met"),
    ).toBeVisible();

    fireEvent.change(password, { target: { value: "SafePassword1!" } });
    expect(
      screen.getByLabelText("At least 8 characters: met"),
    ).toBeVisible();
    expect(
      screen.getByLabelText("One lowercase letter: met"),
    ).toBeVisible();
    expect(
      screen.getByLabelText("One uppercase letter: met"),
    ).toBeVisible();
    expect(screen.getByLabelText("One number: met")).toBeVisible();
    expect(
      screen.getByLabelText("One special character: met"),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toBeVisible();
  });

  it("validates registration email on blur and focuses the first invalid field", async () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const name = screen.getByLabelText("Full name");
    const email = screen.getByLabelText(/Email address/);
    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.blur(email);
    expect(await screen.findByText("Enter a valid email address.")).toBeVisible();

    fireEvent.change(email, { target: { value: "alex@example.com" } });
    const form = screen.getByRole("button", { name: "Create account" }).closest("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);
    expect(name).toHaveFocus();
  });

  it("sets browser autocomplete attributes for registration credentials", () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Full name")).toHaveAttribute("autocomplete", "name");
    expect(screen.getByLabelText(/Email address/)).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
  });

  it.each([
    ["lowercase letter", "PASSWORD1!"],
    ["number", "Password!"],
    ["special character", "Password1"],
    ["128 characters", `Password1!${"a".repeat(120)}`],
  ])("rejects a password that violates the %s rule", async (requirement, password) => {
    const register = vi.spyOn(api, "register");

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Alex User" },
    });
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: password },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: password },
    });
    const form = screen
      .getByRole("button", { name: "Create account" })
      .closest("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);

    expect(await screen.findByRole("alert")).toBeVisible();
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(requirement);
  });

  it("accepts a password that meets the backend policy", async () => {
    vi.spyOn(api, "register").mockResolvedValue({
      message: "User registered successfully",
      user,
    });

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<h1>Log in</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Alex User" },
    });
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeVisible();
    expect(api.register).toHaveBeenCalledWith({
      name: "Alex User",
      email: "alex@example.com",
      password: "SafePassword1!",
    });
  });

  it("rejects mismatched registration passwords before calling the API", async () => {
    const register = vi.spyOn(api, "register");

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Alex User" },
    });
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "DifferentPassword1!" },
    });
    const form = screen
      .getByRole("button", { name: "Create account" })
      .closest("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Passwords do not match.",
    );
    expect(register).not.toHaveBeenCalled();
  });

  it("shows a registration API error in the form", async () => {
    vi.spyOn(api, "register").mockRejectedValue(
      new Error("Email address is already registered"),
    );

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Alex User" },
    });
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "SafePassword1!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email address is already registered",
    );
  });
});

describe("mobile navigation accessibility", () => {
  it("exposes menu state and closes it on logout", () => {
    const onLogout = vi.fn();

    render(
      <MemoryRouter>
        <Header auth={userAuth} onLogout={onLogout} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("link", { name: /security/i })).not.toBeInTheDocument();
    const menuButton = screen.getByRole("button", { name: "Open menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menuButton).toHaveAttribute("aria-controls", "mobile-navigation");

    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: `Logout (${user.name})` }));

    expect(onLogout).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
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
          updated_at: null,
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

  it("searches and sorts the admin event inventory", async () => {
    const artsEvent = {
      ...event,
      id: 8,
      event_code: "ARTS2027",
      name: "Arts Festival",
      ticket_price: 400,
    };
    vi.spyOn(api, "adminEvents").mockResolvedValue([event, artsEvent]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 2,
      upcoming_events: 2,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 6,
      cancelled_bookings: 0,
    });

    render(<AdminEventsTestPage />);

    expect(await screen.findByRole("heading", { name: event.name })).toBeVisible();
    expect(screen.getByText("Confirmed tickets sold")).toBeVisible();
    expect(screen.getByText("Cancelled bookings")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Search events"), {
      target: { value: "Arts" },
    });
    expect(await screen.findByRole("heading", { name: artsEvent.name })).toBeVisible();
    expect(screen.queryByRole("heading", { name: event.name })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search events"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText("Sort events"), {
      target: { value: "price" },
    });
    await waitFor(() => {
      expect(
        screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
      ).toEqual([artsEvent.name, event.name]);
    });
  });

  it("validates event price, whole-number seats, and future date before saving", async () => {
    const createEvent = vi.spyOn(api, "createEvent");
    vi.spyOn(api, "adminEvents").mockResolvedValue([]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });

    render(<AdminEventsTestPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Create event/ }));
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "INVALID2027" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Invalid Event" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Mumbai Arena" },
    });
    fireEvent.change(screen.getByLabelText("Date & time"), {
      target: { value: "2000-01-01T12:00" },
    });
    fireEvent.change(screen.getByLabelText("Ticket price (INR)"), {
      target: { value: "-1" },
    });
    fireEvent.change(screen.getByLabelText("Seats"), {
      target: { value: "1.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));

    expect(await screen.findByText("Event date must be in the future.")).toBeVisible();
    expect(screen.getByText("Price must be at least ₹0.")).toBeVisible();
    expect(screen.getByText("Seats must be a whole number greater than 0.")).toBeVisible();
    expect(createEvent).not.toHaveBeenCalled();
  });

  it("warns before discarding unsaved event changes", async () => {
    vi.spyOn(api, "adminEvents").mockResolvedValue([]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<AdminEventsTestPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Create event/ }));
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Unsaved Event" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(confirm).toHaveBeenCalledWith(
      "Discard your unsaved event changes?",
    );
    expect(screen.getByRole("dialog", { name: "Create event" })).toBeVisible();
  });

  it("shows a duplicate event-code response beside the event-code field", async () => {
    vi.spyOn(api, "adminEvents").mockResolvedValue([]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });
    vi.spyOn(api, "createEvent").mockRejectedValue(
      new ApiError("Event code already exists", 409),
    );

    render(<AdminEventsTestPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Create event/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "Create event" });
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "TECH2027" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "New Tech Event" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Mumbai Arena" },
    });
    fireEvent.change(screen.getByLabelText("Date & time"), {
      target: { value: "2027-10-10T12:00" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save event" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Event code already exists",
    );
    expect(within(dialog).getByLabelText(/Event code/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("creates an event and reloads the admin inventory", async () => {
    const newEvent = {
      ...event,
      id: 82,
      event_code: "NEW2027",
      name: "New Tech Event",
      venue: "Mumbai Arena",
      ticket_price: 250,
      total_seats: 30,
      available_seats: 30,
    };
    vi.spyOn(api, "adminEvents")
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([newEvent]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });
    const createEvent = vi.spyOn(api, "createEvent").mockResolvedValue(newEvent);

    render(<AdminEventsTestPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Create event/ }));
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "NEW2027" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "New Tech Event" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Mumbai Arena" },
    });
    fireEvent.change(screen.getByLabelText("Date & time"), {
      target: { value: "2027-10-10T12:00" },
    });
    fireEvent.change(screen.getByLabelText("Ticket price (INR)"), {
      target: { value: "250" },
    });
    fireEvent.change(screen.getByLabelText("Seats"), {
      target: { value: "30" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "A practical engineering conference." },
    });
    fireEvent.change(screen.getByLabelText("Banner image URL"), {
      target: { value: "https://example.com/new-event.jpg" },
    });
    fireEvent.change(screen.getByLabelText("Organizer name"), {
      target: { value: "Engineering Guild" },
    });
    fireEvent.change(screen.getByLabelText("Organizer contact"), {
      target: { value: "hello@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Event policies"), {
      target: { value: "Tickets are non-transferable." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));

    expect(await screen.findByRole("heading", { name: "New Tech Event" })).toBeVisible();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Event created successfully.",
    );
    expect(createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        event_code: "NEW2027",
        name: "New Tech Event",
        venue: "Mumbai Arena",
        ticket_price: 250,
        total_seats: 30,
        description: "A practical engineering conference.",
        banner_image_url: "https://example.com/new-event.jpg",
        organizer_name: "Engineering Guild",
        organizer_contact: "hello@example.com",
        policies: "Tickets are non-transferable.",
      }),
      adminAuth.token,
    );
    expect(api.adminEvents).toHaveBeenCalledTimes(2);
  });

  it("updates an event from its editor", async () => {
    const updatedEvent = { ...event, name: "Updated Tech Summit" };
    vi.spyOn(api, "adminEvents")
      .mockResolvedValueOnce([event])
      .mockResolvedValueOnce([updatedEvent]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 1,
      upcoming_events: 1,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 3,
      cancelled_bookings: 0,
    });
    const updateEvent = vi
      .spyOn(api, "updateEvent")
      .mockResolvedValue(updatedEvent);

    render(<AdminEventsTestPage />);

    expect(await screen.findByRole("heading", { name: event.name })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Updated Tech Summit" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));

    expect(
      await screen.findByRole("heading", { name: "Updated Tech Summit" }),
    ).toBeVisible();
    expect(updateEvent).toHaveBeenCalledWith(
      event.id,
      expect.objectContaining({ name: "Updated Tech Summit" }),
      adminAuth.token,
    );
  });

  it("requires named confirmation before deleting an event", async () => {
    vi.spyOn(api, "adminEvents").mockResolvedValueOnce([event]).mockResolvedValueOnce([]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 1,
      upcoming_events: 1,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 3,
      cancelled_bookings: 0,
    });
    const deleteEvent = vi.spyOn(api, "deleteEvent").mockResolvedValue({
      message: "Event deleted",
    });

    render(<AdminEventsTestPage />);

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog", { name: "Delete event?" });
    expect(dialog).toHaveTextContent(event.name);
    expect(deleteEvent).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete event" }));

    expect(await screen.findByText("No events in inventory")).toBeVisible();
    expect(deleteEvent).toHaveBeenCalledWith(event.id, adminAuth.token);
  });

  it("adds seats and reloads the admin inventory", async () => {
    const expandedEvent = {
      ...event,
      total_seats: event.total_seats + 50,
      available_seats: event.available_seats + 50,
    };
    vi.spyOn(api, "adminEvents")
      .mockResolvedValueOnce([event])
      .mockResolvedValueOnce([expandedEvent]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 1,
      upcoming_events: 1,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 53,
      cancelled_bookings: 0,
    });
    const addSeats = vi.spyOn(api, "addSeats").mockResolvedValue({
      message: "Seats added",
      event: expandedEvent,
    });

    render(<AdminEventsTestPage />);

    expect(await screen.findByText(event.name)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Add seats" }));
    expect(screen.getByRole("dialog", { name: "Add seats" })).toHaveTextContent(
      "3 seats → 53 seats",
    );
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Add seats" })).getByRole(
        "button",
        { name: "Add seats" },
      ),
    );

    expect(await screen.findByText("53 seats available")).toBeVisible();
    expect(addSeats).toHaveBeenCalledWith(event.id, 50, adminAuth.token);
  });

  it("shows an authorization error returned while saving an event in the modal", async () => {
    vi.spyOn(api, "adminEvents").mockResolvedValue([]);
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });
    vi.spyOn(api, "createEvent").mockRejectedValue(
      new ApiError("Not authorized to create events", 403),
    );

    render(<AdminEventsTestPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Create event/ }));
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "NEW2027" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "New Tech Event" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Mumbai Arena" },
    });
    fireEvent.change(screen.getByLabelText("Date & time"), {
      target: { value: "2027-10-10T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));

    expect(
      await within(screen.getByRole("dialog")).findByRole("alert"),
    ).toHaveTextContent("Not authorized to create events");
  });

  it("shows a 401 error when an admin inventory request is unauthorized", async () => {
    vi.spyOn(api, "adminEvents").mockRejectedValue(
      new ApiError("Authentication required", 401),
    );
    vi.spyOn(api, "adminDashboard").mockResolvedValue({
      total_events: 0,
      upcoming_events: 0,
      total_bookings: 0,
      confirmed_tickets_sold: 0,
      available_seats: 0,
      cancelled_bookings: 0,
    });

    render(<AdminEventsTestPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Authentication required",
    );
  });
});
