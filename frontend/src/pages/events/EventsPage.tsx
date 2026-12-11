import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api, type Event } from "../../api";
import { CARD_IMAGES } from "../../constants/eventImages";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "../../utils/presentation";

export function EventsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  async function loadEvents() {
    setLoading(true);
    setError("");
    try {
      const hasFilters = Boolean(
        query.trim() ||
          startDate ||
          endDate ||
          minPrice ||
          maxPrice ||
          category !== "All",
      );
      if (auth && hasFilters) {
        const result = await api.searchEvents(
          {
            name: query.trim() || undefined,
            category: category === "All" ? undefined : category,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            min_price: minPrice ? Number(minPrice) : undefined,
            max_price: maxPrice ? Number(maxPrice) : undefined,
          },
          auth.token,
        );
        setEvents(result.events);
      } else {
        setEvents(await api.events(auth?.token ?? ""));
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, [auth?.token, category, startDate, endDate, minPrice, maxPrice]);

  const filteredEvents = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return events.filter(
      (event) =>
        (category === "All" ||
          event.category.toLowerCase() === category.toLowerCase()) &&
        (!normalized ||
          [event.name, event.venue, event.category, event.event_code].some(
            (value) => value.toLowerCase().includes(normalized),
          )),
    );
  }, [events, query, category]);

  return (
    <>
      <section className="events-hero">
        <div className="events-hero-inner">
          <div>
            <h1>Discover live events near you</h1>
            <p>
              Browse upcoming concerts, conferences, sports matchups, and
              theatre shows with live seat counts.
            </p>
          </div>
          <form
            className="event-search"
            onSubmit={(event) => {
              event.preventDefault();
              void loadEvents();
            }}
          >
            <div>
              <span className="material-symbols-outlined">search</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by event name or venue..."
              />
            </div>
            <button className="button secondary" type="submit">
              Search
            </button>
          </form>
        </div>
      </section>
      <main className="events-main">
        <section className="filter-bar" aria-label="Event filters">
          <div className="category-chips">
            {["All", "Concert", "Conference", "Sports", "Theatre"].map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  className={category === item ? "chip active" : "chip"}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ),
            )}
          </div>
          <div className="advanced-filters">
            <label>
              From
              <input
                type="date"
                max={endDate || undefined}
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>
            <label>
              To
              <input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>
            <label>
              Min price (₹)
              <input
                type="number"
                min="0"
                max={maxPrice || undefined}
                step="0.01"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
              />
            </label>
            <label>
              Max price (₹)
              <input
                type="number"
                min={minPrice || 0}
                step="0.01"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              />
            </label>
            {(startDate || endDate || minPrice || maxPrice) && (
              <button
                className="clear-filter"
                type="button"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setMinPrice("");
                  setMaxPrice("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
        <div className="section-title">
          <div>
            <h2>Upcoming events</h2>
            <span className="count-badge">{filteredEvents.length} events</span>
          </div>
        </div>
        {error && (
          <div className="error-banner standalone" role="alert">
            <span className="material-symbols-outlined">error</span>
            <div>
              <strong>Events are unavailable</strong>
              <span>{error}</span>
            </div>
            <button
              className="button outline"
              type="button"
              onClick={() => void loadEvents()}
            >
              Try again
            </button>
          </div>
        )}
        {loading ? (
          <div className="event-grid">
            {[1, 2, 3, 4].map((item) => (
              <div className="event-card skeleton-card" key={item}>
                <div />
                <div>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ))}
          </div>
        ) : filteredEvents.length ? (
          <div className="event-grid">
            {filteredEvents.map((event, index) => {
              const started = new Date(event.date_time).getTime() <= Date.now();
              const soldOut = event.available_seats <= 0;
              return (
                <article
                  className={soldOut ? "event-card sold-out" : "event-card"}
                  key={event.id}
                >
                  <button
                    className="event-card-image"
                    type="button"
                    onClick={() => navigate(`/events/${event.id}`)}
                    aria-label={`View ${event.name}`}
                  >
                    <img src={CARD_IMAGES[index % CARD_IMAGES.length]} alt="" />
                  </button>
                  <div className="event-card-body">
                    <div className="event-card-meta">
                      <span className={`category-badge ${categoryClass(event.category)}`}>
                        {event.category}
                      </span>
                      {soldOut ? (
                        <span className="seat-badge sold">Sold out</span>
                      ) : started ? (
                        <span className="seat-badge">Started</span>
                      ) : (
                        <span className="seat-badge available">
                          {event.available_seats} seats left
                        </span>
                      )}
                    </div>
                    <h3>{event.name}</h3>
                    <p>{event.venue}</p>
                    <p className="event-date">{formatDate(event.date_time)}</p>
                  </div>
                  <footer>
                    <strong>From {formatCurrency(event.ticket_price)}</strong>
                    <button
                      className="button primary"
                      type="button"
                      disabled={soldOut || started}
                      onClick={() => navigate(`/events/${event.id}`)}
                    >
                      {soldOut ? "Sold out" : started ? "Started" : "Book"}
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <section className="empty-state">
            <span className="material-symbols-outlined">confirmation_number</span>
            <h3>{events.length ? "No matching events" : "No upcoming events"}</h3>
            <p>
              {events.length
                ? "Try another search or category."
                : "The next great plan is on its way. Check back soon."}
            </p>
            {auth?.user.role === "ADMIN" && (
              <Link className="button primary" to="/admin">
                Manage events
              </Link>
            )}
          </section>
        )}
      </main>
    </>
  );
}
