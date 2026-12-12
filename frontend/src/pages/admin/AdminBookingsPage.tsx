import { useEffect, useState, type FormEvent } from "react";

import { api, type AdminBookingPage } from "../../api";
import { AdminSidebar } from "../../components/AdminSidebar";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { errorMessage, formatDate } from "../../utils/presentation";

type BookingFilters = {
  search?: string;
  status?: "CONFIRMED" | "CANCELLED";
  start_date?: string;
  end_date?: string;
};

export function AdminBookingsPage({
  auth,
}: Readonly<{ auth: AuthState }>) {
  const [data, setData] = useState<AdminBookingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [startDateInput, setStartDateInput] = useState("");
  const [endDateInput, setEndDateInput] = useState("");
  const [filters, setFilters] = useState<BookingFilters>({});

  useEffect(() => {
    if (!auth) return;
    let active = true;
    setLoading(true);
    setError("");
    api.adminBookings({ page, page_size: 10, ...filters }, auth.token)
      .then((response) => {
        if (active) setData(response);
      })
      .catch((caught: unknown) => {
        if (active) setError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auth?.token, page, filters, refresh]);

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    if (startDateInput && endDateInput && startDateInput > endDateInput) {
      setError("Start date cannot be later than end date.");
      return;
    }
    const status =
      statusInput === "CONFIRMED" || statusInput === "CANCELLED"
        ? statusInput
        : undefined;
    setPage(1);
    setFilters({
      search: searchInput.trim() || undefined,
      status,
      start_date: startDateInput || undefined,
      end_date: endDateInput || undefined,
    });
  }

  function clearFilters() {
    setSearchInput("");
    setStatusInput("");
    setStartDateInput("");
    setEndDateInput("");
    setPage(1);
    setFilters({});
  }

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 0;
  const rangeStart = data?.total
    ? (page - 1) * (data?.page_size ?? 10) + 1
    : 0;
  const rangeEnd = data ? Math.min(page * data.page_size, data.total) : 0;

  return (
    <main className="admin-main" id="main-content">
      <AdminSidebar active="bookings" />
      <section className="admin-content">
        <div className="admin-heading">
          <div>
            <h1>Bookings &amp; sales</h1>
            <p>Review customer bookings and confirmed booking value.</p>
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
              onClick={() => setRefresh((value) => value + 1)}
            >
              Retry
            </button>
          </div>
        )}
        <section
          className="stats-grid admin-booking-stats"
          aria-label="All booking summary"
        >
          <article>
            <div>
              <span>Total bookings</span>
              <span className="material-symbols-outlined">receipt_long</span>
            </div>
            <strong>{data?.summary.total_bookings ?? "—"}</strong>
            <small>All booking records</small>
          </article>
          <article>
            <div>
              <span>Confirmed</span>
              <span className="material-symbols-outlined">task_alt</span>
            </div>
            <strong>{data?.summary.confirmed_bookings ?? "—"}</strong>
            <small>Current confirmed bookings</small>
          </article>
          <article>
            <div>
              <span>Cancelled</span>
              <span className="material-symbols-outlined">event_busy</span>
            </div>
            <strong>{data?.summary.cancelled_bookings ?? "—"}</strong>
            <small>Cancelled booking records</small>
          </article>
          <article>
            <div>
              <span>Confirmed value</span>
              <span className="material-symbols-outlined">payments</span>
            </div>
            <strong className="admin-booking-value">
              {data
                ? formatCurrency(data.summary.confirmed_booking_value)
                : "—"}
            </strong>
            <small>Confirmed booking totals · INR</small>
          </article>
        </section>
        <form className="admin-booking-filters" onSubmit={applyFilters}>
          <label>
            Search
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Customer, event, or code"
            />
          </label>
          <label>
            Status
            <select
              value={statusInput}
              onChange={(event) => setStatusInput(event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
          <label>
            Booked from
            <input
              type="date"
              max={endDateInput || undefined}
              value={startDateInput}
              onChange={(event) => setStartDateInput(event.target.value)}
            />
          </label>
          <label>
            Booked to
            <input
              type="date"
              min={startDateInput || undefined}
              value={endDateInput}
              onChange={(event) => setEndDateInput(event.target.value)}
            />
          </label>
          <div className="admin-filter-actions">
            <button className="button primary" type="submit">
              Apply filters
            </button>
            <button
              className="button outline"
              type="button"
              onClick={clearFilters}
            >
              Clear
            </button>
          </div>
        </form>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading all bookings...
          </div>
        ) : data?.bookings.length ? (
          <>
            <div className="admin-booking-table-wrap">
              <table className="admin-booking-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Event</th>
                    <th>Booked on</th>
                    <th>Tickets</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td data-label="Reference">
                        <span className="booking-reference">
                          BK-{booking.id}
                        </span>
                      </td>
                      <td data-label="Customer">
                        <strong>{booking.customer_name}</strong>
                        <span className="table-secondary">
                          {booking.customer_email}
                        </span>
                      </td>
                      <td data-label="Event">
                        <strong>{booking.event_name}</strong>
                        <span className="table-secondary">
                          {booking.event_code} · {booking.venue}
                        </span>
                      </td>
                      <td data-label="Booked on">
                        {formatDate(booking.booked_at)}
                      </td>
                      <td data-label="Tickets">{booking.tickets}</td>
                      <td data-label="Total">
                        <strong>{formatCurrency(booking.total_price)}</strong>
                      </td>
                      <td data-label="Status">
                        <span
                          className={`status ${booking.status.toLowerCase()}`}
                        >
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-pagination">
              <span>
                Showing {rangeStart}–{rangeEnd} of {data.total} bookings
              </span>
              <div>
                <button
                  className="button outline"
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {Math.max(totalPages, 1)}
                </span>
                <button
                  className="button outline"
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : !error ? (
          <section className="empty-state">
            <span className="material-symbols-outlined">receipt_long</span>
            <h3>No bookings found</h3>
            <p>Bookings matching these filters will appear here.</p>
            {Object.values(filters).some(Boolean) && (
              <button
                className="button outline"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </section>
        ) : null}
      </section>
    </main>
  );
}
