import { useRef, useState, type FormEvent } from "react";

import type { Event, EventInput } from "../api";
import { useDialogAccessibility } from "../hooks/useDialogAccessibility";

type EventEditorProps = Readonly<{
  event: Event | null;
  error?: string;
  eventCodeError?: string;
  onClose: () => void;
  onEventCodeChange: () => void;
  onSave: (input: EventInput) => void;
}>;

function eventDateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function EventEditor({
  event,
  error,
  eventCodeError,
  onClose,
  onEventCodeChange,
  onSave,
}: EventEditorProps) {
  const dialogRef = useRef<HTMLElement | null>(null);
  const [eventCode, setEventCode] = useState(event?.event_code ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState(event?.category ?? "Concert");
  const [description, setDescription] = useState(event?.description ?? "");
  const [bannerImageUrl, setBannerImageUrl] = useState(
    event?.banner_image_url ?? "",
  );
  const [organizerName, setOrganizerName] = useState(
    event?.organizer_name ?? "",
  );
  const [organizerContact, setOrganizerContact] = useState(
    event?.organizer_contact ?? "",
  );
  const [policies, setPolicies] = useState(event?.policies ?? "");
  const [dateTime, setDateTime] = useState(
    event ? eventDateTimeLocal(event.date_time) : "",
  );
  const [price, setPrice] = useState(event ? Number(event.ticket_price) : 85);
  const [seats, setSeats] = useState(event?.total_seats ?? 250);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);

  function requestClose() {
    if (dirty && !window.confirm("Discard your unsaved event changes?")) return;
    onClose();
  }

  useDialogAccessibility({ open: true, dialogRef, onClose: requestClose });

  function submit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const nextErrors: Record<string, string> = {};
    const startsAt = new Date(dateTime).getTime();
    if (!Number.isFinite(startsAt) || startsAt <= Date.now()) {
      nextErrors.dateTime = "Event date must be in the future.";
    }
    if (!Number.isFinite(price) || price < 0) {
      nextErrors.price = "Price must be at least ₹0.";
    }
    if (!Number.isInteger(seats) || seats < 1) {
      nextErrors.seats = "Seats must be a whole number greater than 0.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      event_code: eventCode,
      name,
      venue,
      category,
      date_time: dateTime ? new Date(dateTime).toISOString() : "",
      description: description.trim() || null,
      banner_image_url: bannerImageUrl.trim() || null,
      organizer_name: organizerName.trim() || null,
      organizer_contact: organizerContact.trim() || null,
      policies: policies.trim() || null,
      ticket_price: price,
      total_seats: seats,
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(mouseEvent) =>
        mouseEvent.target === mouseEvent.currentTarget && requestClose()
      }
    >
      <section
        ref={dialogRef}
        className="modal-card event-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-editor-title"
        tabIndex={-1}
      >
        <header>
          <h2 id="event-editor-title">
            {event ? "Edit event" : "Create event"}
          </h2>
          <button
            className="icon-button"
            type="button"
            aria-label="Close"
            onClick={requestClose}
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
        <form noValidate onSubmit={submit}>
          <label className="field span-two">
            <span>Event code</span>
            <input
              type="text"
              value={eventCode}
              aria-invalid={Boolean(eventCodeError)}
              aria-describedby={eventCodeError ? "event-code-error" : undefined}
              onChange={(formEvent) => {
                setEventCode(formEvent.target.value);
                setDirty(true);
                onEventCodeChange();
              }}
              required
            />
            {eventCodeError && (
              <span
                className="field-error"
                id="event-code-error"
                role="alert"
              >
                {eventCodeError}
              </span>
            )}
          </label>
          <label className="field span-two">
            <span>Event name</span>
            <input
              type="text"
              value={name}
              onChange={(formEvent) => {
                setName(formEvent.target.value);
                setDirty(true);
              }}
              required
            />
          </label>
          <label className="field">
            <span>Venue</span>
            <input
              type="text"
              value={venue}
              onChange={(formEvent) => {
                setVenue(formEvent.target.value);
                setDirty(true);
              }}
              required
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select
              value={category}
              onChange={(formEvent) => {
                setCategory(formEvent.target.value);
                setDirty(true);
              }}
            >
              <option>Concert</option>
              <option>Conference</option>
              <option>Sports</option>
              <option>Theatre</option>
            </select>
          </label>
          <label className="field span-two">
            <span>Date &amp; time</span>
            <input
              type="datetime-local"
              value={dateTime}
              onChange={(formEvent) => {
                setDateTime(formEvent.target.value);
                setDirty(true);
              }}
              required
            />
            {errors.dateTime && (
              <span className="field-error" role="alert">
                {errors.dateTime}
              </span>
            )}
          </label>
          <label className="field span-two">
            <span>Description</span>
            <textarea
              value={description}
              onChange={(formEvent) => {
                setDescription(formEvent.target.value);
                setDirty(true);
              }}
              rows={4}
            />
          </label>
          <label className="field span-two">
            <span>Banner image URL</span>
            <input
              type="url"
              value={bannerImageUrl}
              onChange={(formEvent) => {
                setBannerImageUrl(formEvent.target.value);
                setDirty(true);
              }}
              placeholder="https://example.com/event-banner.jpg"
            />
          </label>
          <label className="field">
            <span>Organizer name</span>
            <input
              type="text"
              value={organizerName}
              onChange={(formEvent) => {
                setOrganizerName(formEvent.target.value);
                setDirty(true);
              }}
            />
          </label>
          <label className="field">
            <span>Organizer contact</span>
            <input
              type="text"
              value={organizerContact}
              onChange={(formEvent) => {
                setOrganizerContact(formEvent.target.value);
                setDirty(true);
              }}
              placeholder="Email or phone"
            />
          </label>
          <label className="field span-two">
            <span>Event policies</span>
            <textarea
              value={policies}
              onChange={(formEvent) => {
                setPolicies(formEvent.target.value);
                setDirty(true);
              }}
              rows={3}
            />
          </label>
          <label className="field">
            <span>Ticket price (INR)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(formEvent) => {
                setPrice(Number(formEvent.target.value));
                setDirty(true);
              }}
              required
            />
            {errors.price && (
              <span className="field-error" role="alert">
                {errors.price}
              </span>
            )}
          </label>
          <label className="field">
            <span>Seats</span>
            <input
              type="number"
              min="1"
              step="1"
              value={seats}
              onChange={(formEvent) => {
                setSeats(Number(formEvent.target.value));
                setDirty(true);
              }}
              required
            />
            {errors.seats && (
              <span className="field-error" role="alert">
                {errors.seats}
              </span>
            )}
          </label>
          <footer className="span-two">
            <button
              className="button outline"
              type="button"
              onClick={requestClose}
            >
              Cancel
            </button>
            <button className="button primary" type="submit">
              Save event
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
