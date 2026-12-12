import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";

import { api, type Booking } from "../../api";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { errorMessage, formatDate } from "../../utils/presentation";

export function BookingConfirmationPage({
  auth,
}: Readonly<{ auth: AuthState }>) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = location.state as { booking?: Booking } | null;
  const rawBookingId = Number(searchParams.get("bookingId"));
  const bookingId =
    Number.isSafeInteger(rawBookingId) && rawBookingId > 0
      ? rawBookingId
      : null;
  const initialBooking =
    state?.booking && (!bookingId || state.booking.id === bookingId)
      ? state.booking
      : null;
  const [booking, setBooking] = useState<Booking | null>(initialBooking);
  const [loading, setLoading] = useState(Boolean(bookingId && !initialBooking));
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  async function loadBooking() {
    if (!auth || !bookingId) return;
    setLoading(true);
    setError("");
    try {
      const bookings = await api.bookings(auth.token);
      const found = bookings.find((item) => item.id === bookingId) ?? null;
      setBooking(found);
      if (!found) {
        setError("This booking could not be found in your booking history.");
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!auth || !bookingId || booking?.id === bookingId) return;
    void loadBooking();
  }, [auth?.token, bookingId, booking?.id]);

  useEffect(() => {
    if (!loading && booking) headingRef.current?.focus();
  }, [loading, booking?.id]);

  if (!auth) return <Navigate to="/login" replace />;
  if (!bookingId && !booking) return <Navigate to="/bookings" replace />;

  if (loading) {
    return (
      <main className="confirmation-main" id="main-content">
        <div className="loading-state">
          <span className="spinner" />
          Loading booking confirmation...
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="confirmation-main" id="main-content">
        <section className="confirmation-card">
          <div className="error-banner standalone" role="alert">
            <span className="material-symbols-outlined">error</span>
            <div>
              <strong>Could not load booking</strong>
              <span>{error || "The booking is not available."}</span>
            </div>
          </div>
          {bookingId && (
            <button className="button outline" type="button" onClick={() => void loadBooking()}>
              Try again
            </button>
          )}
          <Link className="button primary" to="/bookings">
            View my bookings
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="confirmation-main" id="main-content">
      <section className="confirmation-card">
        <span className="confirmation-check">
          <span className="material-symbols-outlined">check_circle</span>
        </span>
        <h1 ref={headingRef} tabIndex={-1}>
          Booking confirmed!
        </h1>
        <p>
          Your booking is confirmed. Reference{" "}
          <strong>#{`BK-${booking.id}`}</strong>.
        </p>
        <div className="confirmation-summary">
          <div className="summary-title">
            <div>
              <small>Event</small>
              <strong>{booking.event_name ?? "Event"}</strong>
            </div>
            <span className={`status ${booking.status.toLowerCase()}`}>
              {booking.status}
            </span>
          </div>
          <div className="summary-grid">
            <div>
              <small>Venue</small>
              <strong>{booking.venue ?? "Venue to be announced"}</strong>
            </div>
            <div>
              <small>Event date</small>
              <strong>
                {booking.event_date_time
                  ? formatDate(booking.event_date_time)
                  : "Date to be announced"}
              </strong>
            </div>
            <div>
              <small>Price per ticket</small>
              <strong>
                {formatCurrency(booking.ticket_price_at_booking)}
              </strong>
            </div>
            <div>
              <small>Tickets</small>
              <strong>{booking.tickets} tickets</strong>
            </div>
            <div>
              <small>Booking date</small>
              <strong>{formatDate(booking.booked_at, false)}</strong>
            </div>
            <div>
              <small>Total paid</small>
              <strong className="total-paid">
                {formatCurrency(booking.total_price)}
              </strong>
            </div>
          </div>
        </div>
        <div className="confirmation-actions">
          <button
            className="button outline"
            type="button"
            onClick={() => window.print()}
          >
            Print confirmation
          </button>
          <Link className="button primary" to="/bookings">
            View my bookings
          </Link>
          <Link className="button outline" to="/events">
            Browse more events
          </Link>
        </div>
      </section>
    </main>
  );
}
