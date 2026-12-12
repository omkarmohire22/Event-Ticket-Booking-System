import { Link } from "react-router-dom";
import { EventImage } from "./EventImage";
import { CARD_IMAGES } from "../constants/eventImages";

export function Brand() {
  return (
    <Link className="brand" to="/events" aria-label="TicketNest home">
      <span className="brand-mark">
        <span className="material-symbols-outlined">confirmation_number</span>
      </span>
      <span>TicketNest</span>
    </Link>
  );
}

export function BrandPanel({
  mode,
}: Readonly<{ mode: "login" | "register" }>) {
  return (
    <section className="auth-brand-panel">
      <EventImage className="auth-brand-image" src={CARD_IMAGES[0]} alt="" />
      <div className="auth-brand-overlay" />
      <div className="auth-brand-logo">
        <Brand />
      </div>
      <div className="auth-brand-copy">
        <span className="auth-kicker">
          {mode === "login"
            ? "Live availability, clear prices"
            : "Your next event starts here"}
        </span>
        <h1>
          {mode === "login"
            ? "Front-row access to every moment worth showing up for."
            : "Find your next event and keep every booking together."}
        </h1>
        <p>
          {mode === "login"
            ? "Discover concerts, tech conferences, championship games, and theatre premieres with clear pricing and live seat counts."
            : "Search by event, venue, category, or date, then review live seat availability before you book."}
        </p>
      </div>
      <p className="auth-trust">
        {mode === "login"
          ? "Upfront ticket prices · Live seat availability"
          : "Instant booking confirmation · Booking history in one place"}
      </p>
    </section>
  );
}
