import { Link } from "react-router-dom";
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
      <img className="auth-brand-image" src={CARD_IMAGES[0]} alt="" />
      <div className="auth-brand-overlay" />
      <div className="auth-brand-logo">
        <Brand />
      </div>
      <div className="auth-brand-copy">
        <span className="auth-kicker">
          {mode === "login" ? "Live events, instant seats" : "Zero hidden fees"}
        </span>
        <h1>
          {mode === "login"
            ? "Front-row access to every moment worth showing up for."
            : "Create your account and book in under sixty seconds."}
        </h1>
        <p>
          {mode === "login"
            ? "Discover concerts, tech conferences, championship games, and theatre premieres with transparent seat counts and instant digital tickets."
            : "Save your favorite venues, track live seat availability, and manage upcoming bookings from any device."}
        </p>
      </div>
      <p className="auth-trust">
        {mode === "login"
          ? "Trusted by 120,000+ eventgoers and 450+ independent venues."
          : "Instant mobile entry · Verified venue partners"}
      </p>
    </section>
  );
}
