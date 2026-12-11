import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api, type Event } from "../../api";
import { CARD_IMAGES } from "../../constants/eventImages";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "../../utils/presentation";

export function EventDetailsPage({
  auth,
}: Readonly<{ auth: AuthState }>) {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [booking, setBooking] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!auth || !eventId) return;
    api.events(auth.token)
      .then((events) => setEvent(events.find((item) => item.id === Number(eventId)) ?? null))
      .catch((caught) => setError(errorMessage(caught)))
      .finally(() => setLoading(false));
  }, [auth, eventId]);

  async function confirmBooking() {
    if (!auth || !event) return;
    setBooking(true);
    setError("");
    try {
      const booking = await api.book(event.id, quantity, auth.token);
      setModalOpen(false);
      navigate("/booking-confirmation", { state: { booking } });
    } catch (caught) {
      setError(errorMessage(caught));
      try {
        const latestEvents = await api.events(auth.token);
        const latestEvent = latestEvents.find((item) => item.id === event.id);
        if (latestEvent) setEvent(latestEvent);
      } catch {
        // Keep the original booking error visible while preserving the event details.
      }
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <main className="events-main">
        <div className="loading-state">
          <span className="spinner" />
          Loading event...
        </div>
      </main>
    );
  }
  if (!event) {
    return (
      <main className="events-main">
        <section className="empty-state">
          <h3>Event not found</h3>
          <Link className="button primary" to="/events">
            Back to events
          </Link>
        </section>
      </main>
    );
  }

  const total = Number(event.ticket_price) * quantity;
  const started = new Date(event.date_time).getTime() <= Date.now();
  const bookingDisabled = event.available_seats <= 0 || started;
  return (
    <main className="events-main detail-main">
      <Link className="back-link" to="/events">
        <span className="material-symbols-outlined">arrow_back</span>
        Back to events
      </Link>
      <div className="detail-banner">
        <img
          src={CARD_IMAGES[event.id % CARD_IMAGES.length]}
          alt={`${event.name} stage`}
        />
        <div>
          <span className={`category-badge ${categoryClass(event.category)}`}>
            {event.category}
          </span>
          <h1>{event.name}</h1>
        </div>
      </div>
      <div className="detail-grid">
        <section className="detail-info">
          <div className="detail-facts">
            <div>
              <span className="detail-icon">
                <span className="material-symbols-outlined">calendar_month</span>
              </span>
              <div>
                <p>Date &amp; time</p>
                <strong>{formatDate(event.date_time)}</strong>
              </div>
            </div>
            <div>
              <span className="detail-icon">
                <span className="material-symbols-outlined">location_on</span>
              </span>
              <div>
                <p>Venue</p>
                <strong>{event.venue}</strong>
              </div>
            </div>
          </div>
          <div>
            <h2>About this event</h2>
            <p>
              Experience {event.name} live at {event.venue}. Digital tickets are
              confirmed instantly and live seat availability is updated after
              every booking.
            </p>
          </div>
        </section>
        <aside className="booking-panel">
          <div>
            <p>Price per ticket</p>
            <strong>{formatCurrency(event.ticket_price)}</strong>
          </div>
          <span
            className={
              event.available_seats <= 3
                ? "seat-badge warning"
                : "seat-badge available"
            }
          >
            {event.available_seats} seats left
          </span>
          <button
            className="button primary full"
            type="button"
            disabled={bookingDisabled}
            onClick={() => setModalOpen(true)}
          >
            {event.available_seats <= 0
              ? "Sold out"
              : started
                ? "Started"
                : "Book tickets"}
          </button>
          <small>Instant confirmation · Secure booking</small>
        </aside>
      </div>
      {modalOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(mouseEvent) =>
            mouseEvent.target === mouseEvent.currentTarget &&
            setModalOpen(false)
          }
        >
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
          >
            <header>
              <div>
                <h2 id="booking-title">Book tickets</h2>
                <p>
                  {event.name} · {formatDate(event.date_time)}
                </p>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setModalOpen(false)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            {error && (
              <div className="error-banner compact" role="alert">
                <span className="material-symbols-outlined">error</span>
                <span>{error}</span>
              </div>
            )}
            <div className="booking-price">
              <span>Price per ticket</span>
              <strong>{formatCurrency(event.ticket_price)}</strong>
            </div>
            <div className="quantity-row">
              <span>Quantity</span>
              <div className="stepper">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() =>
                    setQuantity((value) => Math.max(1, value - 1))
                  }
                >
                  <span className="material-symbols-outlined">remove</span>
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((value) =>
                      Math.min(event.available_seats, value + 1),
                    )
                  }
                >
                  <span className="material-symbols-outlined">add</span>
                </button>
              </div>
            </div>
            {quantity >= event.available_seats && (
              <div className="error-banner compact" role="alert">
                <span className="material-symbols-outlined">error</span>
                <span>Only {event.available_seats} seats left for this event</span>
              </div>
            )}
            <div className="total-row">
              <span>Total amount</span>
              <strong>{formatCurrency(total)}</strong>
            </div>
            <footer>
              <button
                className="button outline"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button
                className="button primary"
                type="button"
                disabled={
                  booking || quantity < 1 || quantity > event.available_seats
                }
                onClick={() => void confirmBooking()}
              >
                {booking ? "Booking..." : "Confirm booking"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
