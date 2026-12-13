import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { api, type Event } from "../../api";
import { AnimatedNumber } from "../../components/AnimatedNumber";
import { EventImage } from "../../components/EventImage";
import { getEventImage } from "../../constants/eventImages";
import { useEventStartRefresh } from "../../hooks/useEventStartRefresh";
import { useInView } from "../../hooks/useInView";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import type { AuthState } from "../../types/auth";
import { formatCurrency } from "../../utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "../../utils/presentation";

export function EventsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const name = searchParams.get("name") ?? "";
  const venue = searchParams.get("venue") ?? "";
  const category = searchParams.get("category") ?? "All";
  const startDate = searchParams.get("start_date") ?? "";
  const endDate = searchParams.get("end_date") ?? "";
  const minPrice = searchParams.get("min_price") ?? "";
  const maxPrice = searchParams.get("max_price") ?? "";
  const [query, setQuery] = useState(name);

  const setUrlFilter = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      if (next.toString() !== searchParams.toString()) setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  async function loadEvents(searchTerm = name) {
    setLoading(true);
    setError("");
    if (!auth) {
      setEvents([]);
      setFilterError("");
      setLoading(false);
      return;
    }

    const invalidDateRange = startDate && endDate && endDate < startDate;
    const invalidPriceRange =
      minPrice &&
      maxPrice &&
      Number(minPrice) > Number(maxPrice);
    if (invalidDateRange) {
      setFilterError("End date cannot be before start date.");
      setEvents([]);
      setLoading(false);
      return;
    }
    if (invalidPriceRange) {
      setFilterError("Minimum price cannot exceed maximum price.");
      setEvents([]);
      setLoading(false);
      return;
    }
    setFilterError("");
    try {
      const hasFilters = Boolean(
        searchTerm ||
          venue ||
          startDate ||
          endDate ||
          minPrice ||
          maxPrice ||
          category !== "All",
      );
      if (hasFilters) {
        const result = await api.searchEvents(
          {
            name: searchTerm || undefined,
            venue: venue || undefined,
            category: category === "All" ? undefined : category,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            min_price: minPrice ? Number(minPrice) : undefined,
            max_price: maxPrice ? Number(maxPrice) : undefined,
          },
          auth?.token ?? "",
        );
        setEvents(result.events);
      } else {
        setEvents(await api.events(auth?.token ?? ""));
      }
    } catch (caught) {
      setError(errorMessage(caught));
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(
      () => setUrlFilter("name", query.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [query, setUrlFilter]);

  useEffect(() => {
    setQuery(name);
  }, [name]);

  useEffect(() => {
    void loadEvents();
  }, [auth?.token, searchParams.toString()]);

  const hasActiveFilters = Boolean(
    name || venue || category !== "All" || startDate || endDate || minPrice || maxPrice,
  );
  const activeFilters = [
    { key: "name", label: "event name", value: name },
    { key: "venue", label: "venue", value: venue },
    { key: "category", label: "category", value: category === "All" ? "" : category },
    { key: "start_date", label: "start date", value: startDate },
    { key: "end_date", label: "end date", value: endDate },
    { key: "min_price", label: "minimum price", value: minPrice ? `₹${minPrice}` : "" },
    { key: "max_price", label: "maximum price", value: maxPrice ? `₹${maxPrice}` : "" },
  ].filter((filter) => filter.value);

  function clearAllFilters() {
    setQuery("");
    setSearchParams(new URLSearchParams());
  }

  const filteredEvents = useMemo(() => {
    return events.filter(
      (event) =>
        category === "All" ||
        event.category.toLowerCase() === category.toLowerCase(),
    );
  }, [events, category]);
  useEventStartRefresh(filteredEvents.map((event) => event.date_time));
  const resultSetKey = filteredEvents.map((event) => event.id).join(",");
  const prefersReducedMotion = usePrefersReducedMotion();
  const {
    ref: eventGridRef,
    isInView: isEventGridInView,
  } = useInView<HTMLDivElement>(resultSetKey, prefersReducedMotion);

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
          {auth && (
            <form
              className="event-search"
              onSubmit={(event) => {
                event.preventDefault();
                if (query.trim() === name) {
                  void loadEvents(query.trim());
                } else {
                  setUrlFilter("name", query.trim());
                }
              }}
            >
              <div>
                <span className="material-symbols-outlined">search</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search event name..."
                  aria-label="Event name"
                />
              </div>
              <button className="button secondary" type="submit">
                Search
              </button>
            </form>
          )}
        </div>
      </section>
      <main className="events-main" id="main-content">
        {!auth ? (
          <section className="empty-state guest-events-prompt">
            <span className="material-symbols-outlined">confirmation_number</span>
            <h2>Sign in to browse events</h2>
            <p>
              Log in to see upcoming events, live seat availability, and booking
              options.
            </p>
            <Link className="button primary" to="/login">
              Log in to explore events
            </Link>
            <Link className="guest-register-link" to="/register">
              New to TicketNest? Create an account
            </Link>
          </section>
        ) : (
          <>
        <section className="filter-bar" aria-label="Event filters">
          <div className="category-chips">
            {["All", "Concert", "Conference", "Sports", "Theatre"].map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  className={category === item ? "chip active" : "chip"}
                  aria-pressed={category === item}
                  onClick={() =>
                    setUrlFilter("category", item === "All" ? "" : item)
                  }
                >
                  {item}
                </button>
              ),
            )}
          </div>
          <div className="advanced-filters">
            <label>
              Venue
              <input
                type="search"
                value={venue}
                onChange={(event) =>
                  setUrlFilter("venue", event.target.value)
                }
                placeholder="Search venue"
              />
            </label>
            <label>
              From
              <input
                type="date"
                max={endDate || undefined}
                value={startDate}
                onChange={(event) =>
                  setUrlFilter("start_date", event.target.value)
                }
              />
            </label>
            <label>
              To
              <input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(event) =>
                  setUrlFilter("end_date", event.target.value)
                }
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
                onChange={(event) =>
                  setUrlFilter("min_price", event.target.value)
                }
              />
            </label>
            <label>
              Max price (₹)
              <input
                type="number"
                min={minPrice || 0}
                step="0.01"
                value={maxPrice}
                onChange={(event) =>
                  setUrlFilter("max_price", event.target.value)
                }
              />
            </label>
            {hasActiveFilters && (
              <button
                className="clear-filter"
                type="button"
                onClick={clearAllFilters}
              >
                Clear all
              </button>
            )}
          </div>
        </section>
        {activeFilters.length > 0 && (
          <div className="active-filters" aria-label="Active filters">
            {activeFilters.map((filter) => (
              <button
                className="filter-chip"
                key={filter.key}
                type="button"
                aria-label={`Remove ${filter.label} filter`}
                onClick={() => setUrlFilter(filter.key, "")}
              >
                {filter.label}: {filter.value} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
        {filterError && (
          <div className="error-banner standalone" role="alert">
            <span className="material-symbols-outlined">error</span>
            <div>
              <strong>Check your filters</strong>
              <span>{filterError}</span>
            </div>
          </div>
        )}
        <div className="section-title">
          <div>
            <h2>Upcoming events</h2>
            <span className="count-badge" aria-live="polite">
              {loading
                ? "Loading…"
                : error
                  ? "Unavailable"
                  : filterError
                    ? "Check filters"
                    : (
                      <>
                        <AnimatedNumber value={filteredEvents.length} />{" "}
                        {filteredEvents.length === 1 ? "event" : "events"}
                      </>
                    )}
            </span>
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
          <div
            ref={eventGridRef}
            className="event-grid"
            role="status"
            aria-label="Loading events"
          >
            {[1, 2, 3, 4].map((item) => (
              <div className="event-card skeleton-card" key={item} aria-hidden="true">
                <div className="skeleton-image" />
                <div className="event-card-body skeleton-body">
                  <i className="skeleton-category" />
                  <i className="skeleton-title" />
                  <i className="skeleton-venue" />
                  <i className="skeleton-date" />
                </div>
                <footer>
                  <i className="skeleton-price" />
                  <i className="skeleton-button" />
                </footer>
              </div>
            ))}
          </div>
        ) : error || filterError ? null : filteredEvents.length ? (
          <div
            ref={eventGridRef}
            className={
              isEventGridInView && !prefersReducedMotion
                ? "event-grid event-grid-enter"
                : "event-grid"
            }
          >
            {filteredEvents.map((event) => {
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
                    <EventImage
                      src={getEventImage(event.id, event.banner_image_url)}
                      alt=""
                    />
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
                      ) : event.available_seats <= 3 ? (
                        <span className="seat-badge warning">
                          Few seats left · {event.available_seats}{" "}
                          {event.available_seats === 1 ? "seat" : "seats"}
                        </span>
                      ) : (
                        <span className="seat-badge available">
                          {event.available_seats}{" "}
                          {event.available_seats === 1 ? "seat" : "seats"} left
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
                      title={
                        soldOut
                          ? "Sold out: no seats are available."
                          : started
                            ? "Booking is closed because this event has started."
                            : undefined
                      }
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
            <h3>{hasActiveFilters ? "No matching events" : "No upcoming events"}</h3>
            <p>
              {hasActiveFilters
                ? "Try another search or category."
                : "The next great plan is on its way. Check back soon."}
            </p>
            {hasActiveFilters && (
              <button
                className="button outline"
                type="button"
                onClick={clearAllFilters}
              >
                Clear filters
              </button>
            )}
            {auth?.user.role === "ADMIN" && (
              <Link className="button primary" to="/admin">
                Manage events
              </Link>
            )}
          </section>
        )}
          </>
        )}
      </main>
    </>
  );
}
