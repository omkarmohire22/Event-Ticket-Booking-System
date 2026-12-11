import { useState, type FormEvent } from "react";

import type { Event, EventInput } from "../api";

type EventEditorProps = Readonly<{
  event: Event | null;
  onClose: () => void;
  onSave: (input: EventInput) => void;
}>;

function eventDateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function EventEditor({ event, onClose, onSave }: EventEditorProps) {
  const [eventCode, setEventCode] = useState(event?.event_code ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState(event?.category ?? "Concert");
  const [dateTime, setDateTime] = useState(
    event ? eventDateTimeLocal(event.date_time) : "",
  );
  const [price, setPrice] = useState(event ? Number(event.ticket_price) : 85);
  const [seats, setSeats] = useState(event?.total_seats ?? 250);

  function submit(formEvent: FormEvent) {
    formEvent.preventDefault();
    onSave({
      event_code: eventCode,
      name,
      venue,
      category,
      date_time: dateTime ? new Date(dateTime).toISOString() : "",
      ticket_price: price,
      total_seats: seats,
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(mouseEvent) =>
        mouseEvent.target === mouseEvent.currentTarget && onClose()
      }
    >
      <section
        className="modal-card event-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-editor-title"
      >
        <header>
          <h2 id="event-editor-title">
            {event ? "Edit event" : "Create event"}
          </h2>
          <button
            className="icon-button"
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>
        <form onSubmit={submit}>
          <label className="field span-two">
            <span>Event code</span>
            <input
              type="text"
              value={eventCode}
              onChange={(formEvent) => setEventCode(formEvent.target.value)}
              required
            />
          </label>
          <label className="field span-two">
            <span>Event name</span>
            <input
              type="text"
              value={name}
              onChange={(formEvent) => setName(formEvent.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Venue</span>
            <input
              type="text"
              value={venue}
              onChange={(formEvent) => setVenue(formEvent.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select
              value={category}
              onChange={(formEvent) => setCategory(formEvent.target.value)}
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
              onChange={(formEvent) => setDateTime(formEvent.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Ticket price (INR)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(formEvent) => setPrice(Number(formEvent.target.value))}
              required
            />
          </label>
          <label className="field">
            <span>Seats</span>
            <input
              type="number"
              min="1"
              value={seats}
              onChange={(formEvent) => setSeats(Number(formEvent.target.value))}
              required
            />
          </label>
          <footer className="span-two">
            <button
              className="button outline"
              type="button"
              onClick={onClose}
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
