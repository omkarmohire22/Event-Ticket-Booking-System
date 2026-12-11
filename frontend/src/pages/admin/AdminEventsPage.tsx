import { useEffect, useState } from "react";

import { api, type Event, type EventInput } from "../../api";
import { AdminSidebar } from "../../components/AdminSidebar";
import { EventEditor } from "../../components/EventEditor";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "../../utils/presentation";

export function AdminEventsPage({
  auth,
}: Readonly<{ auth: AuthState }>) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Event | "new" | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<Event | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<Event | null>(null);
  const [extraSeats, setExtraSeats] = useState(50);

  async function loadEvents() {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      setEvents(await api.events(auth.token));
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
    try {
      if (typeof editor === "object" && editor) {
        await api.updateEvent(editor.id, input, auth.token);
      } else {
        await api.createEvent(input, auth.token);
      }
      setEditor(null);
      await loadEvents();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function removeEvent(event: Event) {
    if (!auth) return;
    try {
      await api.deleteEvent(event.id, auth.token);
      setDeleteEvent(null);
      await loadEvents();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function addSeats() {
    if (!auth || !seatsEvent) return;
    try {
      await api.addSeats(seatsEvent.id, extraSeats, auth.token);
      setSeatsEvent(null);
      await loadEvents();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  const availableSeats = events.reduce(
    (sum, event) => sum + event.available_seats,
    0,
  );
  return (
    <main className="admin-main">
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
            onClick={() => setEditor("new")}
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
        <div className="stats-grid">
          <article>
            <div>
              <span>Total events</span>
              <span className="material-symbols-outlined">event</span>
            </div>
            <strong>{events.length}</strong>
            <small>{events.length ? "Live inventory" : "No events yet"}</small>
          </article>
          <article>
            <div>
              <span>Seats available</span>
              <span className="material-symbols-outlined">event_seat</span>
            </div>
            <strong>{availableSeats.toLocaleString()}</strong>
            <small>Across active events</small>
          </article>
          <article>
            <div>
              <span>Event management</span>
              <span className="material-symbols-outlined">
                confirmation_number
              </span>
            </div>
            <strong>
              {events.filter((event) => event.available_seats > 0).length}
            </strong>
            <small>Active events</small>
          </article>
        </div>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading inventory...
          </div>
        ) : (
          <div className="admin-cards">
            {events.map((event) => (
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
                  <span
                    className={
                      event.available_seats <= 3
                        ? "seat-badge warning"
                        : "seat-badge available"
                    }
                  >
                    {event.available_seats} seats
                  </span>
                </div>
                <div className="admin-card-actions">
                  <button type="button" onClick={() => setSeatsEvent(event)}>
                    Add seats
                  </button>
                  <button type="button" onClick={() => setEditor(event)}>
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
            {!events.length && (
              <section className="empty-state">
                <span className="material-symbols-outlined">event</span>
                <h3>No events in inventory</h3>
                <button
                  className="button primary"
                  type="button"
                  onClick={() => setEditor("new")}
                >
                  Create the first event
                </button>
              </section>
            )}
          </div>
        )}
      </section>
      {editor && (
        <EventEditor
          event={typeof editor === "object" ? editor : null}
          onClose={() => setEditor(null)}
          onSave={(input) => void saveEvent(input)}
        />
      )}
      {seatsEvent && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setSeatsEvent(null)
          }
        >
          <section className="modal-card small" role="dialog" aria-modal="true">
            <h2>Add seats</h2>
            <p>Increase capacity for {seatsEvent.name}.</p>
            <label className="field">
              <span>Additional seats</span>
              <input
                type="number"
                min="1"
                value={extraSeats}
                onChange={(event) => setExtraSeats(Number(event.target.value))}
              />
            </label>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={() => setSeatsEvent(null)}
              >
                Cancel
              </button>
              <button
                className="button primary"
                type="button"
                onClick={() => void addSeats()}
                disabled={extraSeats < 1}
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
            event.target === event.currentTarget && setDeleteEvent(null)
          }
        >
          <section
            className="modal-card small"
            role="alertdialog"
            aria-modal="true"
          >
            <h2>Delete event?</h2>
            <p>This will permanently remove {deleteEvent.name}.</p>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={() => setDeleteEvent(null)}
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
