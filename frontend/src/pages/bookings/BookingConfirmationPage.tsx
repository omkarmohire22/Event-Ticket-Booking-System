import { Link, Navigate, useLocation } from "react-router-dom";

import type { Booking } from "../../api";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/presentation";

export function BookingConfirmationPage() {
  const location = useLocation();
  const state = location.state as { booking?: Booking } | null;
  const booking = state?.booking;
  if (!booking) return <Navigate to="/bookings" replace />;

  return (
    <main className="confirmation-main">
      <section className="confirmation-card">
        <span className="confirmation-check">
          <span className="material-symbols-outlined">check_circle</span>
        </span>
        <h1>Booking confirmed!</h1>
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
              <small>Event date</small>
              <strong>
                {booking.event_date_time
                  ? formatDate(booking.event_date_time)
                  : "Date to be announced"}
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
