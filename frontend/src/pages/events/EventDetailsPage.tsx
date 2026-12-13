import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api, type Event } from "../../api";
import { EventImage } from "../../components/EventImage";
import { getEventImage } from "../../constants/eventImages";
import { useDialogAccessibility } from "../../hooks/useDialogAccessibility";
import { useEventStartRefresh } from "../../hooks/useEventStartRefresh";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  categoryClass,
  errorMessage,
  formatDate,
  formatRelativeStart,
} from "../../utils/presentation";

function createIdempotencyKey(): string {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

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
  const bookingDialogRef = useRef<HTMLElement | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  useEventStartRefresh([event?.date_time]);
  const closeBookingDialog = useCallback(() => {
    idempotencyKeyRef.current = null;
    setModalOpen(false);
  }, []);
  useDialogAccessibility({
    open: modalOpen,
    dialogRef: bookingDialogRef,
    onClose: closeBookingDialog,
  });

  useEffect(() => {
    if (!auth || !eventId) {
      setLoading(false);
      return;
    }
    api.event(Number(eventId), auth?.token ?? "")
      .then(setEvent)
      .catch((caught) => setError(errorMessage(caught)))
      .finally(() => setLoading(false));
  }, [auth?.token, eventId]);

  async function confirmBooking() {
    if (!auth || !event || booking) return;
    setBooking(true);
    setError("");
    try {
      idempotencyKeyRef.current ??= createIdempotencyKey();
      const booking = await api.book(
        event.id,
        quantity,
        auth.token,
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = null;
      setModalOpen(false);
      navigate(`/booking-confirmation?bookingId=${booking.id}`, {
        state: { booking },
      });
    } catch (caught) {
      setError(errorMessage(caught));
      try {
        setEvent(await api.event(event.id, auth.token));
      } catch (refreshError) {
        setError(
          `${errorMessage(caught)} Could not refresh event availability: ${errorMessage(refreshError)}`,
        );
      }
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <main className="events-main" id="main-content">
        <div className="loading-state">
          <span className="spinner" />
          Loading event...
        </div>
      </main>
    );
  }
  if (!auth) {
    return (
      <main className="events-main" id="main-content">
        <section className="empty-state guest-events-prompt">
          <span className="material-symbols-outlined">confirmation_number</span>
          <h1>Sign in to view event details</h1>
          <p>Log in to check current availability and book your tickets.</p>
          <Link className="button primary" to="/login">
            Log in to continue
          </Link>
          <Link className="guest-register-link" to="/register">
            New to TicketNest? Create an account
          </Link>
        </section>
      </main>
    );
  }
  if (!event) {
    return (
      <main className="events-main" id="main-content">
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
  const relativeStart = formatRelativeStart(event.date_time);
  return (
    <main className="events-main detail-main" id="main-content">
      <Link className="back-link" to="/events">
        <span className="material-symbols-outlined">arrow_back</span>
        Back to events
      </Link>
      <div className="detail-banner">
        <EventImage
          src={getEventImage(event.id, event.banner_image_url)}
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
                {relativeStart && (
                  <small className="relative-start">{relativeStart}</small>
                )}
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
            <p className="detail-copy">
              {event.description || "The organizer has not added a description yet."}
            </p>
          </div>
          {(event.organizer_name || event.organizer_contact) && (
            <div className="detail-organizer">
              <h2>Organizer</h2>
              {event.organizer_name && <p>{event.organizer_name}</p>}
              {event.organizer_contact && (
                <p>
                  <a href={`mailto:${event.organizer_contact}`}>
                    {event.organizer_contact}
                  </a>
                </p>
              )}
            </div>
          )}
          {event.policies && (
            <div className="detail-policies">
              <h2>Event policies</h2>
              <p>{event.policies}</p>
            </div>
          )}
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
            {event.available_seats}{" "}
            {event.available_seats === 1 ? "seat" : "seats"} left
          </span>
          <button
            className="button primary full"
            type="button"
            disabled={bookingDisabled}
            title={
              event.available_seats <= 0
                ? "Sold out: no seats are available."
                : started
                  ? "Booking is closed because this event has started."
                  : undefined
            }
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
            closeBookingDialog()
          }
        >
          <section
            ref={bookingDialogRef}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            tabIndex={-1}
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
                onClick={closeBookingDialog}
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
                    setQuantity((value) => {
                      const next = Math.max(1, value - 1);
                      if (next !== value) idempotencyKeyRef.current = null;
                      return next;
                    })
                  }
                >
                  <span className="material-symbols-outlined">remove</span>
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                  setQuantity((value) => {
                    const next = Math.min(event.available_seats, value + 1);
                    if (next !== value) idempotencyKeyRef.current = null;
                    return next;
                  })
                  }
                >
                  <span className="material-symbols-outlined">add</span>
                </button>
              </div>
            </div>
            {quantity >= event.available_seats && (
              <div className="error-banner compact" role="alert">
                <span className="material-symbols-outlined">error</span>
                <span>
                  Only {event.available_seats}{" "}
                  {event.available_seats === 1 ? "seat" : "seats"} left for this
                  event
                </span>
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
                onClick={closeBookingDialog}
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
