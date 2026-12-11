import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api, type Booking } from "../../api";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { errorMessage, formatDate } from "../../utils/presentation";

export function BookingsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelId, setCancelId] = useState<number | null>(null);

  async function loadBookings() {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      setBookings(await api.bookings(auth.token));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings();
  }, [auth?.token]);

  async function cancelBooking(id: number) {
    if (!auth) return;
    try {
      await api.cancelBooking(id, auth.token);
      setCancelId(null);
      await loadBookings();
      await api.events(auth.token);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  const selected = bookings.find((booking) => booking.id === cancelId);
  return (
    <main className="bookings-main">
      <div className="bookings-heading">
        <div>
          <h1>My Bookings</h1>
          <p>View upcoming tickets, past events, and manage cancellations.</p>
        </div>
      </div>
      {error && (
        <div className="error-banner standalone" role="alert">
          <span className="material-symbols-outlined">error</span>
          <div>
            <strong>Could not load bookings</strong>
            <span>{error}</span>
          </div>
          <button
            className="button outline"
            type="button"
            onClick={() => void loadBookings()}
          >
            Try again
          </button>
        </div>
      )}
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Loading bookings...
        </div>
      ) : bookings.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Venue</th>
                <th>Event date</th>
                <th>Tickets</th>
                <th>Total</th>
                <th>Booked on</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => {
                const name = booking.event_name ?? booking.event?.name ?? "Event";
                const venue =
                  booking.venue ?? booking.event?.venue ?? "Venue to be announced";
                const date =
                  booking.event_date_time ?? booking.event?.date_time ?? "";
                const started = date
                  ? new Date(date).getTime() <= Date.now()
                  : false;
                const canCancel =
                  booking.status.toUpperCase() !== "CANCELLED" && !started;
                return (
                  <tr key={booking.id}>
                    <td data-label="Event">
                      <strong>{name}</strong>
                    </td>
                    <td data-label="Venue">{venue}</td>
                    <td data-label="Event date">
                      {date ? formatDate(date) : "Date to be announced"}
                    </td>
                    <td data-label="Tickets">{booking.tickets}</td>
                    <td data-label="Total">
                      <strong>{formatCurrency(booking.total_price)}</strong>
                    </td>
                    <td data-label="Booked on">
                      {formatDate(booking.booked_at, false)}
                    </td>
                    <td data-label="Status">
                      <span className={`status ${booking.status.toLowerCase()}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="table-action" data-label="Action">
                      {canCancel ? (
                        <button
                          className="button cancel"
                          type="button"
                          onClick={() => setCancelId(booking.id)}
                        >
                          Cancel
                        </button>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="empty-state booking-empty">
          <span className="material-symbols-outlined">confirmation_number</span>
          <h3>No bookings yet</h3>
          <p>
            When you book tickets for an event, your order details and entry
            passes will appear here.
          </p>
          <Link className="button primary" to="/events">
            Browse events
          </Link>
        </section>
      )}
      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setCancelId(null)
          }
        >
          <section
            className="modal-card small"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
          >
            <h2 id="cancel-title">Cancel this booking?</h2>
            <p>
              You are cancelling {selected.tickets} tickets for{" "}
              <strong>
                {selected.event_name ?? selected.event?.name ?? "this event"}
              </strong>
              . Your seats will be released.
            </p>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={() => setCancelId(null)}
              >
                Keep booking
              </button>
              <button
                className="button danger"
                type="button"
                onClick={() => void cancelBooking(selected.id)}
              >
                Cancel booking
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
