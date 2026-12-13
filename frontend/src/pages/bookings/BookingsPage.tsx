import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { api, type Booking } from "../../api";
import { useToast } from "../../context/ToastContext";
import { useDialogAccessibility } from "../../hooks/useDialogAccessibility";
import { useEventStartRefresh } from "../../hooks/useEventStartRefresh";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { errorMessage, formatDate } from "../../utils/presentation";

export function BookingsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeTab, setActiveTab] = useState<
    "UPCOMING" | "PAST" | "CANCELLED"
  >("UPCOMING");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "CONFIRMED" | "CANCELLED"
  >("ALL");
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const cancelDialogRef = useRef<HTMLElement | null>(null);
  useEventStartRefresh(
    bookings.map((booking) => booking.event_date_time ?? booking.event?.date_time),
  );
  const closeCancelDialog = useCallback(() => setCancelId(null), []);
  useDialogAccessibility({
    open: cancelId !== null,
    dialogRef: cancelDialogRef,
    onClose: closeCancelDialog,
  });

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
    if (!auth || cancelBusy) return;
    setCancelBusy(true);
    setError("");
    try {
      const result = await api.cancelBooking(id, auth.token);
      setCancelId(null);
      setActiveTab("CANCELLED");
      showToast(
        `${result.message} ${result.tickets_restored} ${
          result.tickets_restored === 1 ? "seat" : "seats"
        } returned to the event inventory.`,
      );
      await loadBookings();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setCancelBusy(false);
    }
  }

  const selected = bookings.find((booking) => booking.id === cancelId);
  const groupedBookings = bookings.reduce(
    (groups, booking) => {
      if (booking.status.toUpperCase() === "CANCELLED") {
        groups.CANCELLED.push(booking);
        return groups;
      }

      const eventDate = booking.event_date_time ?? booking.event?.date_time;
      if (eventDate && new Date(eventDate).getTime() <= Date.now()) {
        groups.PAST.push(booking);
      } else {
        groups.UPCOMING.push(booking);
      }
      return groups;
    },
    {
      UPCOMING: [] as Booking[],
      PAST: [] as Booking[],
      CANCELLED: [] as Booking[],
    },
  );
  const searchTerm = bookingSearch.trim().toUpperCase().replace(/^BK-/, "");
  const visibleBookings = (searchTerm || statusFilter !== "ALL"
    ? bookings
    : groupedBookings[activeTab]
  ).filter((booking) => {
    const matchesId = !searchTerm || String(booking.id).includes(searchTerm);
    const matchesStatus =
      statusFilter === "ALL" ||
      booking.status.toUpperCase() === statusFilter;
    return matchesId && matchesStatus;
  });
  const hasBookingFilters = Boolean(searchTerm) || statusFilter !== "ALL";
  const bookingTabs = [
    { key: "UPCOMING" as const, label: "Upcoming" },
    { key: "PAST" as const, label: "Past" },
    { key: "CANCELLED" as const, label: "Cancelled" },
  ];
  return (
    <main className="bookings-main" id="main-content">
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
      {!loading && bookings.length > 0 && (
        <div className="booking-tabs" role="tablist" aria-label="Booking status">
          {bookingTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label} ({groupedBookings[tab.key].length})
            </button>
          ))}
        </div>
      )}
      {!loading && bookings.length > 0 && (
        <div className="booking-filters">
          <label className="field">
            <span>Search by booking ID</span>
            <input
              type="search"
              value={bookingSearch}
              onChange={(event) => setBookingSearch(event.target.value)}
              placeholder="e.g. BK-145"
            />
          </label>
          <label className="field">
            <span>Filter by booking status</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as "ALL" | "CONFIRMED" | "CANCELLED",
                )
              }
            >
              <option value="ALL">All statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
        </div>
      )}
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Loading bookings...
        </div>
      ) : visibleBookings.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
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
              {visibleBookings.map((booking) => {
                const name = booking.event_name ?? booking.event?.name ?? "Event";
                const venue =
                  booking.venue ?? booking.event?.venue ?? "Venue to be announced";
                const date =
                  booking.event_date_time ?? booking.event?.date_time ?? "";
                const started = date
                  ? new Date(date).getTime() <= Date.now()
                  : false;
                const canCancel =
                  booking.status.toUpperCase() === "CONFIRMED" && !started;
                const unavailableReason =
                  booking.status.toUpperCase() === "CANCELLED"
                    ? "Already cancelled"
                    : started
                      ? "Event has started"
                      : "Not eligible for cancellation";
                return (
                  <tr key={booking.id}>
                    <td data-label="Booking ID">
                      <Link
                        to={`/booking-confirmation?bookingId=${booking.id}`}
                        className="booking-reference"
                      >
                        BK-{booking.id}
                      </Link>
                    </td>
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
                          onClick={() => {
                            setCancelId(booking.id);
                          }}
                        >
                          Cancel
                        </button>
                      ) : (
                        <span>{unavailableReason}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : bookings.length === 0 || !loading ? (
        <section className="empty-state booking-empty">
          <span className="material-symbols-outlined">confirmation_number</span>
          <h3>
            {bookings.length === 0
              ? "No bookings yet"
              : hasBookingFilters
                ? "No bookings match these filters."
                : `No ${activeTab.toLowerCase()} bookings`}
          </h3>
          <p>
            {bookings.length === 0
              ? "When you book tickets for an event, your order details and entry passes will appear here."
              : hasBookingFilters
                ? "Try a different booking ID or status."
                : `There are no ${activeTab.toLowerCase()} bookings in your history.`}
          </p>
          {hasBookingFilters ? (
            <button
              className="button outline"
              type="button"
              onClick={() => {
                setBookingSearch("");
                setStatusFilter("ALL");
              }}
            >
              Clear filters
            </button>
          ) : (
            <Link className="button primary" to="/events">
              Browse events
            </Link>
          )}
        </section>
      ) : null}
      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setCancelId(null)
          }
        >
          <section
            ref={cancelDialogRef}
            className="modal-card small"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            tabIndex={-1}
          >
            <h2 id="cancel-title">Cancel this booking?</h2>
            <p>
              You are cancelling {selected.tickets}{" "}
              {selected.tickets === 1 ? "ticket" : "tickets"} for{" "}
              <strong>
                {selected.event_name ?? selected.event?.name ?? "this event"}
              </strong>
              . {selected.tickets}{" "}
              {selected.tickets === 1 ? "seat" : "seats"} will be returned to
              event inventory.
            </p>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={closeCancelDialog}
                disabled={cancelBusy}
              >
                Keep booking
              </button>
              <button
                className="button danger"
                type="button"
                onClick={() => void cancelBooking(selected.id)}
                disabled={cancelBusy}
              >
                {cancelBusy ? "Cancelling..." : "Cancel booking"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
