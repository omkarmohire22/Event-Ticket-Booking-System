import { useCallback, useEffect, useRef, useState } from "react";

import {
  api,
  ApiError,
  type AdminDashboard,
  type Event,
  type EventInput,
} from "../../api";
import { AdminSidebar } from "../../components/AdminSidebar";
import { EventEditor } from "../../components/EventEditor";
import { useToast } from "../../context/ToastContext";
import { useDialogAccessibility } from "../../hooks/useDialogAccessibility";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "../../utils/presentation";

export function AdminEventsPage({
  auth,
}: Readonly<{ auth: AuthState }>) {
  const { showToast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editorError, setEditorError] = useState("");
  const [eventCodeError, setEventCodeError] = useState("");
  const [editor, setEditor] = useState<Event | "new" | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<Event | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<Event | null>(null);
  const [extraSeats, setExtraSeats] = useState(50);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "name" | "price" | "seats">(
    "date",
  );
  const seatsDialogRef = useRef<HTMLElement | null>(null);
  const deleteDialogRef = useRef<HTMLElement | null>(null);
  const closeSeatsDialog = useCallback(() => setSeatsEvent(null), []);
  const closeDeleteDialog = useCallback(() => setDeleteEvent(null), []);
  useDialogAccessibility({
    open: seatsEvent !== null,
    dialogRef: seatsDialogRef,
    onClose: closeSeatsDialog,
  });
  useDialogAccessibility({
    open: deleteEvent !== null,
    dialogRef: deleteDialogRef,
    onClose: closeDeleteDialog,
  });

  async function loadEvents() {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      const [inventory, metrics] = await Promise.all([
        api.adminEvents(auth.token),
        api.adminDashboard(auth.token),
      ]);
      setEvents(inventory);
      setDashboard(metrics);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, [auth?.token]);

  async function saveEvent(input: EventInput) {
    if (!auth) return;
    setEditorError("");
    setEventCodeError("");
    const editing = typeof editor === "object" && editor !== null;
    try {
      if (editing) {
        await api.updateEvent(editor.id, input, auth.token);
      } else {
        await api.createEvent(input, auth.token);
      }
      setEditor(null);
      showToast(editing ? "Event updated successfully." : "Event created successfully.");
      await loadEvents();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setEventCodeError(errorMessage(caught));
      } else {
        setEditorError(errorMessage(caught));
      }
    }
  }

  async function removeEvent(event: Event) {
    if (!auth) return;
    try {
      await api.deleteEvent(event.id, auth.token);
      setDeleteEvent(null);
      showToast("Event deleted successfully.");
      await loadEvents();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function addSeats() {
    if (!auth || !seatsEvent) return;
    try {
      const eventName = seatsEvent.name;
      await api.addSeats(seatsEvent.id, extraSeats, auth.token);
      setSeatsEvent(null);
      showToast(`Seats added to ${eventName}.`);
      await loadEvents();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  const visibleEvents = events
    .filter((event) =>
      `${event.name} ${event.event_code} ${event.venue}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .sort((left, right) => {
      if (sortBy === "name") return left.name.localeCompare(right.name);
      if (sortBy === "price") {
        return Number(left.ticket_price) - Number(right.ticket_price);
      }
      if (sortBy === "seats") return left.available_seats - right.available_seats;
      return new Date(left.date_time).getTime() - new Date(right.date_time).getTime();
    });
  return (
    <main className="admin-main" id="main-content">
      <AdminSidebar active="events" />
      <section className="admin-content">
        <div className="admin-heading">
          <div>
            <h1>Events Management</h1>
            <p>Create events, adjust seat inventory, and monitor bookings.</p>
          </div>
          <button
            className="button primary"
            type="button"
            onClick={() => {
              setEditorError("");
              setEventCodeError("");
              setEditor("new");
            }}
          >
            <span className="material-symbols-outlined">add</span>
            Create event
          </button>
        </div>
        {error && (
          <div className="error-banner standalone" role="alert">
            <span className="material-symbols-outlined">error</span>
            <span>{error}</span>
          </div>
        )}
        <div className="stats-grid admin-dashboard-stats">
          <article>
            <div>
              <span>Total events</span>
              <span className="material-symbols-outlined">event</span>
            </div>
            <strong>{dashboard?.total_events ?? "—"}</strong>
            <small>All event inventory</small>
          </article>
          <article>
            <div>
              <span>Upcoming events</span>
              <span className="material-symbols-outlined">upcoming</span>
            </div>
            <strong>{dashboard?.upcoming_events ?? "—"}</strong>
            <small>Open for discovery</small>
          </article>
          <article>
            <div>
              <span>Total bookings</span>
              <span className="material-symbols-outlined">
                confirmation_number
              </span>
            </div>
            <strong>{dashboard?.total_bookings ?? "—"}</strong>
            <small>Confirmed and cancelled</small>
          </article>
          <article>
            <div>
              <span>Confirmed tickets sold</span>
              <span className="material-symbols-outlined">sell</span>
            </div>
            <strong>
              {dashboard?.confirmed_tickets_sold.toLocaleString() ?? "—"}
            </strong>
            <small>Current confirmed bookings</small>
          </article>
          <article>
            <div>
              <span>Available seats</span>
              <span className="material-symbols-outlined">event_seat</span>
            </div>
            <strong>
              {dashboard?.available_seats.toLocaleString() ?? "—"}
            </strong>
            <small>Across upcoming events</small>
          </article>
          <article>
            <div>
              <span>Cancelled bookings</span>
              <span className="material-symbols-outlined">event_busy</span>
            </div>
            <strong>{dashboard?.cancelled_bookings ?? "—"}</strong>
            <small>Booking records retained</small>
          </article>
        </div>
        <div className="admin-event-controls">
          <label className="field">
            <span>Search events</span>
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Name, venue, or event code"
            />
          </label>
          <label className="field">
            <span>Sort events</span>
            <select
              value={sortBy}
              onChange={(inputEvent) =>
                setSortBy(
                  inputEvent.target.value as
                    | "date"
                    | "name"
                    | "price"
                    | "seats",
                )
              }
            >
              <option value="date">Event date: earliest first</option>
              <option value="name">Event name: A to Z</option>
              <option value="price">Price: low to high</option>
              <option value="seats">Available seats: low to high</option>
            </select>
          </label>
        </div>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading inventory...
          </div>
        ) : (
          <div className="admin-cards">
            {visibleEvents.map((event) => (
              <article className="admin-event-card" key={event.id}>
                <div className="admin-card-heading">
                  <div>
                    <small>{event.event_code}</small>
                    <h2>{event.name}</h2>
                    <p>
                      {event.venue} · {formatDate(event.date_time, false)}
                    </p>
                  </div>
                  <span
                    className={`category-badge ${categoryClass(event.category)}`}
                  >
                    {event.category}
                  </span>
                </div>
                <div className="admin-card-facts">
                  <strong>{formatCurrency(event.ticket_price)}</strong>
                  <div className="admin-seat-inventory">
                    <span
                      className={
                        event.available_seats <= 3
                          ? "seat-badge warning"
                          : "seat-badge available"
                      }
                    >
                      {event.available_seats}{" "}
                      {event.available_seats === 1 ? "seat" : "seats"}{" "}
                      available
                    </span>
                    <small>{event.total_seats} total</small>
                  </div>
                </div>
                <div className="admin-card-actions">
                  <button type="button" onClick={() => setSeatsEvent(event)}>
                    Add seats
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditorError("");
                      setEventCodeError("");
                      setEditor(event);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="danger-link"
                    type="button"
                    onClick={() => setDeleteEvent(event)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
            {!visibleEvents.length && (
              <section className="empty-state">
                <span className="material-symbols-outlined">event</span>
                <h3>{events.length ? "No matching events" : "No events in inventory"}</h3>
                {events.length ? (
                  <button
                    className="button outline"
                    type="button"
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </button>
                ) : (
                  <button
                    className="button primary"
                    type="button"
                    onClick={() => {
                      setEditorError("");
                      setEventCodeError("");
                      setEditor("new");
                    }}
                  >
                    Create the first event
                  </button>
                )}
              </section>
            )}
          </div>
        )}
      </section>
      {editor && (
        <EventEditor
          event={typeof editor === "object" ? editor : null}
          error={editorError}
          eventCodeError={eventCodeError}
          onClose={() => setEditor(null)}
          onEventCodeChange={() => setEventCodeError("")}
          onSave={(input) => void saveEvent(input)}
        />
      )}
      {seatsEvent && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && closeSeatsDialog()
          }
        >
          <section
            ref={seatsDialogRef}
            className="modal-card small"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-seats-title"
            tabIndex={-1}
          >
            <h2 id="add-seats-title">Add seats</h2>
            <p>Increase capacity for {seatsEvent.name}.</p>
            <p className="seat-capacity-preview">
              {seatsEvent.total_seats} seats →{" "}
              {seatsEvent.total_seats + extraSeats} seats
            </p>
            <label className="field">
              <span>Additional seats</span>
              <input
                type="number"
                min="1"
                step="1"
                value={extraSeats}
                onChange={(event) => setExtraSeats(Number(event.target.value))}
                aria-invalid={!Number.isInteger(extraSeats) || extraSeats < 1}
                aria-describedby={
                  !Number.isInteger(extraSeats) || extraSeats < 1
                    ? "extra-seats-error"
                    : undefined
                }
              />
            </label>
            {(!Number.isInteger(extraSeats) || extraSeats < 1) && (
              <span className="field-error" id="extra-seats-error" role="alert">
                Enter a whole number greater than 0.
              </span>
            )}
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={closeSeatsDialog}
              >
                Cancel
              </button>
              <button
                className="button primary"
                type="button"
                onClick={() => void addSeats()}
                disabled={!Number.isInteger(extraSeats) || extraSeats < 1}
              >
                Add seats
              </button>
            </footer>
          </section>
        </div>
      )}
      {deleteEvent && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && closeDeleteDialog()
          }
        >
          <section
            ref={deleteDialogRef}
            className="modal-card small"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-event-title"
            tabIndex={-1}
          >
            <h2 id="delete-event-title">Delete event?</h2>
            <p>This will permanently remove {deleteEvent.name}.</p>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={closeDeleteDialog}
              >
                Cancel
              </button>
              <button
                className="button danger"
                type="button"
                onClick={() => void removeEvent(deleteEvent)}
              >
                Delete event
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
