import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  api,
  ApiError,
  type AdminBookingPage,
  type Booking,
  type Event,
  type EventInput,
  type User,
} from "./api";
import { formatCurrency } from "./utils/formatCurrency";

type AuthState = { token: string; user: User } | null;

const TOKEN_KEY = "gather.access-token";
const USER_KEY = "gather.user";
const CARD_IMAGES = [
  "https://lh3.googleusercontent.com/aida/ALJJyrDJyFnRB1hOqe_yJEor0ydr29xwCztdB78PTdTXsblG4KkuyFLdpFvA6T_MDycyg8V0B0uge4kzRRgock8GI7lySKITyWCkqnoq94atRh6RL_refy_4f3nzDBxJuxlMO95tfmAxh-eAqNz1BjH9y_dTEw3LdjU4jH_SZebRCNXkl7kwM3nAMtEfmHWzQDxPuOMRB-NS3MfeVdQlq710dT_Om7ghYOvQo6MpNQzPLsGcye7-R4iEUA",
  "https://lh3.googleusercontent.com/aida/ALJJyrDal_sLJIT2tPYh1TPv_DzNu5fjf5wFePRmtIrVhfnRJuOx8w0K-SN9quiUiI_Ex-xH1bscibR6EGTmF1n6O0C51JpQKJgHXmvqeRo7RTAeQTHgVEZk6IIwlkUdFVQtLhhx_gartMgT2AMSUD1VhVLxvvf3uT_LQeqrJjLrHbfo1FCBWdfcUQBw4JNe8AW6_AMxgY_PPWbafswh08ovK2wmlxUl2fLbde2pykVWThC_qy5MzxmMoJ0YtA",
  "https://lh3.googleusercontent.com/aida/ALJJyrD8hhrIGB4FqYdlv4FFo38WrNbYDEMm5EOH_KINiznXYCkIuTDl_bSaUPVBsz-euIs8t71eHqymMWEr-XfRLGb7x2SFPIHNfSTEKtiNKUw7ChcnYnhe_s3VmU7Bah0x7vRQUejoqrH-jy794EegVe1o59ekoyWC7AFs4WqGUs8lG8_2JS7qdgEWolbelf0IG18qdrk5LOmoAfaYBTCDztlp1ssffsCgPC3vJHpfLF0aJm2T",
  "https://lh3.googleusercontent.com/aida/ALJJyrDRcwYKNYU3u8Pja72MOQNrdEPEn2_yc6nIiES_OImKqHfl22_HGV7XAWNNvv7hoTF4MEOI6-2VXtnhrk2HBcCVMqu8HRSfUiGa-sTtnyWL8KVbxHthzBMZp7cA5-mva5f3ootLuzB7ELFZ-9G9vOQBR_wT_-n1SKZIepWQSeYR-OLI_h1DbDH3zCpCBzd37Qy9Y2OEiPdaQpO8w-969DAvcSKHqEqsAcWXHIugsTHzR34pWhHn2w",
];

function readSavedAuth(): AuthState {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    return token && user ? { token, user: JSON.parse(user) as User } : null;
  } catch {
    return null;
  }
}

function formatDate(value: string, includeTime = true): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  return new Intl.DateTimeFormat("en-US", includeTime
    ? { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function categoryClass(category: string): string {
  return ["concert", "conference", "sports", "theatre"].includes(category.toLowerCase())
    ? category.toLowerCase()
    : "concert";
}

function Brand() {
  return (
    <Link className="brand" to="/events" aria-label="TicketNest home">
      <span className="brand-mark"><span className="material-symbols-outlined">confirmation_number</span></span>
      <span>TicketNest</span>
    </Link>
  );
}

function Header({ auth, onLogout }: Readonly<{ auth: AuthState; onLogout: () => void }>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isAdmin = auth?.user.role === "ADMIN";
  const initials = auth?.user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "EV";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            <Link className={location.pathname.startsWith("/events") ? "nav-item active" : "nav-item"} to="/events">Events</Link>
            <Link className={location.pathname === "/bookings" ? "nav-item active" : "nav-item"} to="/bookings">My Bookings</Link>
            {isAdmin && (
              <Link className={location.pathname.startsWith("/admin") ? "nav-item active" : "nav-item"} to="/admin">
                <span className="material-symbols-outlined">admin_panel_settings</span>
                Admin
              </Link>
            )}
          </nav>
        </div>
        <button className="mobile-menu-button" type="button" aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)}>
          <span className="material-symbols-outlined">{menuOpen ? "close" : "menu"}</span>
        </button>
        {auth ? (
          <div className="account">
            <span className="avatar">{initials}</span>
            <span className="account-name">{auth.user.name}</span>
            <button className="icon-button logout-button" type="button" onClick={onLogout} aria-label="Log out">
              <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        ) : (
          <Link className="button primary compact" to="/login">Log in</Link>
        )}
      </div>
      {menuOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          <Link to="/events" onClick={() => setMenuOpen(false)}>Events</Link>
          <Link to="/bookings" onClick={() => setMenuOpen(false)}>My Bookings</Link>
          {isAdmin && <Link to="/admin" onClick={() => setMenuOpen(false)}>Admin</Link>}
          {auth ? <button type="button" onClick={onLogout}>Logout ({auth.user.name})</button> : <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>}
        </nav>
      )}
    </header>
  );
}

function AppShell({ auth, onLogout, children }: Readonly<{ auth: AuthState; onLogout: () => void; children: ReactNode }>) {
  return (
    <div className="app-shell">
      <Header auth={auth} onLogout={onLogout} />
      {children}
    </div>
  );
}

function ProtectedRoute({ auth, children }: Readonly<{ auth: AuthState; children: ReactNode }>) {
  return auth ? <>{children}</> : <Navigate to="/login" replace />;
}

function AdminRoute({ auth, children }: Readonly<{ auth: AuthState; children: ReactNode }>) {
  if (!auth) return <Navigate to="/login" replace />;
  return auth.user.role === "ADMIN" ? <>{children}</> : <Navigate to="/forbidden" replace />;
}

function BrandPanel({ mode }: Readonly<{ mode: "login" | "register" }>) {
  return (
    <section className="auth-brand-panel">
      <img className="auth-brand-image" src={CARD_IMAGES[0]} alt="" />
      <div className="auth-brand-overlay" />
      <div className="auth-brand-logo"><Brand /></div>
      <div className="auth-brand-copy">
        <span className="auth-kicker">{mode === "login" ? "Live events, instant seats" : "Zero hidden fees"}</span>
        <h1>{mode === "login" ? "Front-row access to every moment worth showing up for." : "Create your account and book in under sixty seconds."}</h1>
        <p>{mode === "login"
          ? "Discover concerts, tech conferences, championship games, and theatre premieres with transparent seat counts and instant digital tickets."
          : "Save your favorite venues, track live seat availability, and manage upcoming bookings from any device."}</p>
      </div>
      <p className="auth-trust">{mode === "login" ? "Trusted by 120,000+ eventgoers and 450+ independent venues." : "Instant mobile entry · Verified venue partners"}</p>
    </section>
  );
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>(readSavedAuth);

  useEffect(() => {
    if (auth) {
      localStorage.setItem(TOKEN_KEY, auth.token);
      localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, [auth]);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    api.currentUser(auth.token)
      .then((user) => {
        if (active) setAuth((current) => current ? { ...current, user } : current);
      })
      .catch((caught) => {
        if (active && caught instanceof ApiError && caught.status === 401) {
          setAuth(null);
        }
      });
    return () => { active = false; };
  }, [auth?.token]);

  function logout() {
    setAuth(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route path="/login" element={<LoginPage auth={auth} setAuth={setAuth} />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/events" element={<AppShell auth={auth} onLogout={logout}><ProtectedRoute auth={auth}><EventsPage auth={auth} /></ProtectedRoute></AppShell>} />
        <Route path="/events/:eventId" element={<AppShell auth={auth} onLogout={logout}><ProtectedRoute auth={auth}><EventDetailsPage auth={auth} /></ProtectedRoute></AppShell>} />
        <Route path="/bookings" element={<AppShell auth={auth} onLogout={logout}><ProtectedRoute auth={auth}><BookingsPage auth={auth} /></ProtectedRoute></AppShell>} />
        <Route path="/booking-confirmation" element={<AppShell auth={auth} onLogout={logout}><ProtectedRoute auth={auth}><BookingConfirmationPage /></ProtectedRoute></AppShell>} />
        <Route path="/admin" element={<AppShell auth={auth} onLogout={logout}><AdminRoute auth={auth}><AdminPage auth={auth} /></AdminRoute></AppShell>} />
        <Route path="/admin/bookings" element={<AppShell auth={auth} onLogout={logout}><AdminRoute auth={auth}><AdminBookingsPage auth={auth} /></AdminRoute></AppShell>} />
        <Route path="/forbidden" element={<AppShell auth={auth} onLogout={logout}><ErrorPage mode="403" /></AppShell>} />
        <Route path="*" element={<AppShell auth={auth} onLogout={logout}><ErrorPage mode="404" /></AppShell>} />
      </Routes>
    </BrowserRouter>
  );
}

function LoginPage({ auth, setAuth }: Readonly<{ auth: AuthState; setAuth: (auth: AuthState) => void }>) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (auth) return <Navigate to="/events" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.login({ email, password });
      setAuth({ token: response.access_token, user: response.user });
      navigate(response.user.role === "ADMIN" ? "/admin" : "/events", { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <BrandPanel mode="login" />
      <main className="auth-form-panel">
        <form className="auth-card" onSubmit={submit}>
          <header><h2>Welcome back</h2><p>Log in to browse upcoming events and manage your tickets.</p></header>
          {error && <div className="error-banner" role="alert"><span className="material-symbols-outlined">error</span><div><strong>Invalid email or password</strong><span>{error}</span></div></div>}
          <label className="field">
            <span>Email address</span>
            <div className="input-with-icon"><span className="material-symbols-outlined">mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></div>
          </label>
          <label className="field">
            <div className="field-label-row"><span>Password</span></div>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />
              <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((show) => !show)}>
                <span className="material-symbols-outlined">{showPassword ? "visibility_off" : "visibility"}</span>
              </button>
            </div>
          </label>
          <button className="button primary full" type="submit" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
          <footer>New to TicketNest? <Link to="/register">Create an account</Link></footer>
        </form>
      </main>
    </div>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Use at least 8 characters with one uppercase letter and one number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api.register({ name, email, password });
      navigate("/login", { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <BrandPanel mode="register" />
      <main className="auth-form-panel">
        <form className="auth-card register-card" onSubmit={submit}>
          <header><h2>Create account</h2><p>Join TicketNest to book concerts, conferences, sports, and theatre.</p></header>
          {error && <div className="error-banner" role="alert"><span className="material-symbols-outlined">error</span><div><strong>Please review your details</strong><span>{error}</span></div></div>}
          <label className="field"><span>Full name</span><input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" required /></label>
          <label className="field"><span>Email address</span><div className="input-with-icon"><span className="material-symbols-outlined">mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></div></label>
          <label className="field">
            <span>Password</span>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required minLength={8} />
              <button type="button" className="password-toggle" aria-label="Show password" onClick={() => setShowPassword((show) => !show)}><span className="material-symbols-outlined">visibility</span></button>
            </div>
            <span className="field-hint">Strong password: at least 8 characters, 1 uppercase, 1 number.</span>
          </label>
          <label className="field"><span>Confirm password</span><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
          <button className="button primary full" type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
          <footer>Already have an account? <Link to="/login">Log in</Link></footer>
        </form>
      </main>
    </div>
  );
}

function EventsPage({ auth }: Readonly<{ auth: AuthState }>) {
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
      const hasFilters = Boolean(query.trim() || startDate || endDate || minPrice || maxPrice || category !== "All");
      if (auth && hasFilters) {
        const result = await api.searchEvents({
          name: query.trim() || undefined,
          category: category === "All" ? undefined : category,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          min_price: minPrice ? Number(minPrice) : undefined,
          max_price: maxPrice ? Number(maxPrice) : undefined,
        }, auth.token);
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
    return events.filter((event) =>
      (category === "All" || event.category.toLowerCase() === category.toLowerCase()) &&
      (!normalized || [event.name, event.venue, event.category, event.event_code].some((value) => value.toLowerCase().includes(normalized))),
    );
  }, [events, query, category]);

  return (
    <>
      <section className="events-hero">
        <div className="events-hero-inner">
          <div><h1>Discover live events near you</h1><p>Browse upcoming concerts, conferences, sports matchups, and theatre shows with live seat counts.</p></div>
          <form className="event-search" onSubmit={(event) => { event.preventDefault(); void loadEvents(); }}>
            <div><span className="material-symbols-outlined">search</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by event name or venue..." /></div>
            <button className="button secondary" type="submit">Search</button>
          </form>
        </div>
      </section>
      <main className="events-main">
        <section className="filter-bar" aria-label="Event filters">
          <div className="category-chips">
            {["All", "Concert", "Conference", "Sports", "Theatre"].map((item) => (
              <button key={item} type="button" className={category === item ? "chip active" : "chip"} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
            ))}
          </div>
          <div className="advanced-filters">
            <label>From<input type="date" max={endDate || undefined} value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
            <label>To<input type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
            <label>Min price (₹)<input type="number" min="0" max={maxPrice || undefined} step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /></label>
            <label>Max price (₹)<input type="number" min={minPrice || 0} step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></label>
            {(startDate || endDate || minPrice || maxPrice) && (
              <button className="clear-filter" type="button" onClick={() => { setStartDate(""); setEndDate(""); setMinPrice(""); setMaxPrice(""); }}>Clear filters</button>
            )}
          </div>
        </section>
        <div className="section-title"><div><h2>Upcoming events</h2><span className="count-badge">{filteredEvents.length} events</span></div></div>
        {error && <div className="error-banner standalone" role="alert"><span className="material-symbols-outlined">error</span><div><strong>Events are unavailable</strong><span>{error}</span></div><button className="button outline" type="button" onClick={() => void loadEvents()}>Try again</button></div>}
        {loading ? (
          <div className="event-grid">{[1, 2, 3, 4].map((item) => <div className="event-card skeleton-card" key={item}><div /><div><i /><i /><i /></div></div>)}</div>
        ) : filteredEvents.length ? (
          <div className="event-grid">
            {filteredEvents.map((event, index) => {
              const started = new Date(event.date_time).getTime() <= Date.now();
              const soldOut = event.available_seats <= 0;
              return (
                <article className={soldOut ? "event-card sold-out" : "event-card"} key={event.id}>
                  <button className="event-card-image" type="button" onClick={() => navigate(`/events/${event.id}`)} aria-label={`View ${event.name}`}>
                    <img src={CARD_IMAGES[index % CARD_IMAGES.length]} alt="" />
                  </button>
                  <div className="event-card-body">
                    <div className="event-card-meta"><span className={`category-badge ${categoryClass(event.category)}`}>{event.category}</span>{soldOut ? <span className="seat-badge sold">Sold out</span> : started ? <span className="seat-badge">Started</span> : <span className="seat-badge available">{event.available_seats} seats left</span>}</div>
                    <h3>{event.name}</h3>
                    <p>{event.venue}</p>
                    <p className="event-date">{formatDate(event.date_time)}</p>
                  </div>
                  <footer><strong>From {formatCurrency(event.ticket_price)}</strong><button className="button primary" type="button" disabled={soldOut || started} onClick={() => navigate(`/events/${event.id}`)}>{soldOut ? "Sold out" : started ? "Started" : "Book"}</button></footer>
                </article>
              );
            })}
          </div>
        ) : (
          <section className="empty-state"><span className="material-symbols-outlined">confirmation_number</span><h3>{events.length ? "No matching events" : "No upcoming events"}</h3><p>{events.length ? "Try another search or category." : "The next great plan is on its way. Check back soon."}</p>{auth?.user.role === "ADMIN" && <Link className="button primary" to="/admin">Manage events</Link>}</section>
        )}
      </main>
    </>
  );
}

function EventDetailsPage({ auth }: Readonly<{ auth: AuthState }>) {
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

  if (loading) return <main className="events-main"><div className="loading-state"><span className="spinner" />Loading event...</div></main>;
  if (!event) return <main className="events-main"><section className="empty-state"><h3>Event not found</h3><Link className="button primary" to="/events">Back to events</Link></section></main>;

  const total = Number(event.ticket_price) * quantity;
  return (
    <main className="events-main detail-main">
      <Link className="back-link" to="/events"><span className="material-symbols-outlined">arrow_back</span>Back to events</Link>
      <div className="detail-banner">
        <img src={CARD_IMAGES[event.id % CARD_IMAGES.length]} alt={`${event.name} stage`} />
        <div><span className={`category-badge ${categoryClass(event.category)}`}>{event.category}</span><h1>{event.name}</h1></div>
      </div>
      <div className="detail-grid">
        <section className="detail-info">
          <div className="detail-facts">
            <div><span className="detail-icon"><span className="material-symbols-outlined">calendar_month</span></span><div><p>Date &amp; time</p><strong>{formatDate(event.date_time)}</strong></div></div>
            <div><span className="detail-icon"><span className="material-symbols-outlined">location_on</span></span><div><p>Venue</p><strong>{event.venue}</strong></div></div>
          </div>
          <div><h2>About this event</h2><p>Experience {event.name} live at {event.venue}. Digital tickets are confirmed instantly and live seat availability is updated after every booking.</p></div>
        </section>
        <aside className="booking-panel">
          <div><p>Price per ticket</p><strong>{formatCurrency(event.ticket_price)}</strong></div>
          <span className={event.available_seats <= 3 ? "seat-badge warning" : "seat-badge available"}>{event.available_seats} seats left</span>
          <button className="button primary full" type="button" disabled={event.available_seats <= 0} onClick={() => setModalOpen(true)}>{event.available_seats <= 0 ? "Sold out" : "Book tickets"}</button>
          <small>Instant confirmation · Secure booking</small>
        </aside>
      </div>
      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="booking-title">
            <header><div><h2 id="booking-title">Book tickets</h2><p>{event.name} · {formatDate(event.date_time)}</p></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setModalOpen(false)}><span className="material-symbols-outlined">close</span></button></header>
            {error && <div className="error-banner compact" role="alert"><span className="material-symbols-outlined">error</span><span>{error}</span></div>}
            <div className="booking-price"><span>Price per ticket</span><strong>{formatCurrency(event.ticket_price)}</strong></div>
            <div className="quantity-row"><span>Quantity</span><div className="stepper"><button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><span className="material-symbols-outlined">remove</span></button><span>{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(event.available_seats, value + 1))}><span className="material-symbols-outlined">add</span></button></div></div>
            {quantity >= event.available_seats && <div className="error-banner compact" role="alert"><span className="material-symbols-outlined">error</span><span>Only {event.available_seats} seats left for this event</span></div>}
            <div className="total-row"><span>Total amount</span><strong>{formatCurrency(total)}</strong></div>
            <footer><button className="button outline" type="button" onClick={() => setModalOpen(false)}>Cancel</button><button className="button primary" type="button" disabled={booking || quantity < 1 || quantity > event.available_seats} onClick={() => void confirmBooking()}>{booking ? "Booking..." : "Confirm booking"}</button></footer>
          </section>
        </div>
      )}
    </main>
  );
}

function BookingsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelId, setCancelId] = useState<number | null>(null);

  async function loadBookings() {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      setBookings(await api.bookings(auth.token));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings();
  }, [auth?.token]);

  async function cancelBooking(id: number) {
    if (!auth) return;
    try {
      await api.cancelBooking(id, auth.token);
      setCancelId(null);
      await loadBookings();
      await api.events(auth.token);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  const selected = bookings.find((booking) => booking.id === cancelId);
  return (
    <main className="bookings-main">
      <div className="bookings-heading"><div><h1>My Bookings</h1><p>View upcoming tickets, past events, and manage cancellations.</p></div></div>
      {error && <div className="error-banner standalone" role="alert"><span className="material-symbols-outlined">error</span><div><strong>Could not load bookings</strong><span>{error}</span></div><button className="button outline" type="button" onClick={() => void loadBookings()}>Try again</button></div>}
      {loading ? <div className="loading-state"><span className="spinner" />Loading bookings...</div> : bookings.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Event</th><th>Venue</th><th>Event date</th><th>Tickets</th><th>Total</th><th>Booked on</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead>
            <tbody>{bookings.map((booking) => {
              const name = booking.event_name ?? booking.event?.name ?? "Event";
              const venue = booking.venue ?? booking.event?.venue ?? "Venue to be announced";
              const date = booking.event_date_time ?? booking.event?.date_time ?? "";
              const started = date ? new Date(date).getTime() <= Date.now() : false;
              const canCancel = booking.status.toUpperCase() !== "CANCELLED" && !started;
              return (
                <tr key={booking.id}>
                  <td data-label="Event"><strong>{name}</strong></td><td data-label="Venue">{venue}</td><td data-label="Event date">{date ? formatDate(date) : "Date to be announced"}</td><td data-label="Tickets">{booking.tickets}</td><td data-label="Total"><strong>{formatCurrency(booking.total_price)}</strong></td><td data-label="Booked on">{formatDate(booking.booked_at, false)}</td>
                  <td data-label="Status"><span className={`status ${booking.status.toLowerCase()}`}>{booking.status}</span></td>
                  <td className="table-action" data-label="Action">{canCancel ? <button className="button cancel" type="button" onClick={() => setCancelId(booking.id)}>Cancel</button> : <span>—</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      ) : (
        <section className="empty-state booking-empty"><span className="material-symbols-outlined">confirmation_number</span><h3>No bookings yet</h3><p>When you book tickets for an event, your order details and entry passes will appear here.</p><Link className="button primary" to="/events">Browse events</Link></section>
      )}
      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setCancelId(null)}>
          <section className="modal-card small" role="alertdialog" aria-modal="true" aria-labelledby="cancel-title">
            <h2 id="cancel-title">Cancel this booking?</h2><p>You are cancelling {selected.tickets} tickets for <strong>{selected.event_name ?? selected.event?.name ?? "this event"}</strong>. Your seats will be released.</p>
            <footer><button className="button outline" type="button" onClick={() => setCancelId(null)}>Keep booking</button><button className="button danger" type="button" onClick={() => void cancelBooking(selected.id)}>Cancel booking</button></footer>
          </section>
        </div>
      )}
    </main>
  );
}

function BookingConfirmationPage() {
  const location = useLocation();
  const state = location.state as { booking?: Booking } | null;
  const booking = state?.booking;
  if (!booking) return <Navigate to="/bookings" replace />;

  return (
    <main className="confirmation-main">
      <section className="confirmation-card">
        <span className="confirmation-check"><span className="material-symbols-outlined">check_circle</span></span>
        <h1>Booking confirmed!</h1>
        <p>Your booking is confirmed. Reference <strong>#{`BK-${booking.id}`}</strong>.</p>
        <div className="confirmation-summary">
          <div className="summary-title"><div><small>Event</small><strong>{booking.event_name ?? "Event"}</strong></div><span className={`status ${booking.status.toLowerCase()}`}>{booking.status}</span></div>
          <div className="summary-grid"><div><small>Event date</small><strong>{booking.event_date_time ? formatDate(booking.event_date_time) : "Date to be announced"}</strong></div><div><small>Tickets</small><strong>{booking.tickets} tickets</strong></div><div><small>Booking date</small><strong>{formatDate(booking.booked_at, false)}</strong></div><div><small>Total paid</small><strong className="total-paid">{formatCurrency(booking.total_price)}</strong></div></div>
        </div>
        <div className="confirmation-actions"><Link className="button primary" to="/bookings">View my bookings</Link><Link className="button outline" to="/events">Browse more events</Link></div>
      </section>
    </main>
  );
}

function AdminSidebar({ active }: Readonly<{ active: "events" | "bookings" }>) {
  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <Link className={active === "events" ? "active" : ""} to="/admin" aria-current={active === "events" ? "page" : undefined}>
        <span className="material-symbols-outlined">event</span>Events inventory
      </Link>
      <Link className={active === "bookings" ? "active" : ""} to="/admin/bookings" aria-current={active === "bookings" ? "page" : undefined}>
        <span className="material-symbols-outlined">receipt_long</span>Bookings &amp; sales
      </Link>
    </aside>
  );
}

function AdminBookingsPage({ auth }: Readonly<{ auth: AuthState }>) {
  const [data, setData] = useState<AdminBookingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [startDateInput, setStartDateInput] = useState("");
  const [endDateInput, setEndDateInput] = useState("");
  const [filters, setFilters] = useState<{
    search?: string;
    status?: "CONFIRMED" | "CANCELLED";
    start_date?: string;
    end_date?: string;
  }>({});

  useEffect(() => {
    if (!auth) return;
    let active = true;
    setLoading(true);
    setError("");
    api.adminBookings({ page, page_size: 10, ...filters }, auth.token)
      .then((response) => {
        if (active) setData(response);
      })
      .catch((caught: unknown) => {
        if (active) setError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [auth?.token, page, filters, refresh]);

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    if (startDateInput && endDateInput && startDateInput > endDateInput) {
      setError("Start date cannot be later than end date.");
      return;
    }
    const status = statusInput === "CONFIRMED" || statusInput === "CANCELLED"
      ? statusInput
      : undefined;
    setPage(1);
    setFilters({
      search: searchInput.trim() || undefined,
      status,
      start_date: startDateInput || undefined,
      end_date: endDateInput || undefined,
    });
  }

  function clearFilters() {
    setSearchInput("");
    setStatusInput("");
    setStartDateInput("");
    setEndDateInput("");
    setPage(1);
    setFilters({});
  }

  const totalPages = data ? Math.ceil(data.total / data.page_size) : 0;
  const rangeStart = data?.total ? (page - 1) * (data?.page_size ?? 10) + 1 : 0;
  const rangeEnd = data ? Math.min(page * data.page_size, data.total) : 0;

  return (
    <main className="admin-main">
      <AdminSidebar active="bookings" />
      <section className="admin-content">
        <div className="admin-heading">
          <div><h1>Bookings &amp; sales</h1><p>Review customer bookings and confirmed booking value.</p></div>
        </div>
        {error && <div className="error-banner standalone" role="alert"><span className="material-symbols-outlined">error</span><div><strong>Could not load bookings</strong><span>{error}</span></div><button className="button outline" type="button" onClick={() => setRefresh((value) => value + 1)}>Retry</button></div>}
        <section className="stats-grid admin-booking-stats" aria-label="All booking summary">
          <article><div><span>Total bookings</span><span className="material-symbols-outlined">receipt_long</span></div><strong>{data?.summary.total_bookings ?? "—"}</strong><small>All booking records</small></article>
          <article><div><span>Confirmed</span><span className="material-symbols-outlined">task_alt</span></div><strong>{data?.summary.confirmed_bookings ?? "—"}</strong><small>Current confirmed bookings</small></article>
          <article><div><span>Cancelled</span><span className="material-symbols-outlined">event_busy</span></div><strong>{data?.summary.cancelled_bookings ?? "—"}</strong><small>Cancelled booking records</small></article>
          <article><div><span>Confirmed value</span><span className="material-symbols-outlined">payments</span></div><strong className="admin-booking-value">{data ? formatCurrency(data.summary.confirmed_booking_value) : "—"}</strong><small>Confirmed booking totals · INR</small></article>
        </section>
        <form className="admin-booking-filters" onSubmit={applyFilters}>
          <label>Search<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Customer, event, or code" /></label>
          <label>Status<select value={statusInput} onChange={(event) => setStatusInput(event.target.value)}><option value="">All statuses</option><option value="CONFIRMED">Confirmed</option><option value="CANCELLED">Cancelled</option></select></label>
          <label>Booked from<input type="date" max={endDateInput || undefined} value={startDateInput} onChange={(event) => setStartDateInput(event.target.value)} /></label>
          <label>Booked to<input type="date" min={startDateInput || undefined} value={endDateInput} onChange={(event) => setEndDateInput(event.target.value)} /></label>
          <div className="admin-filter-actions"><button className="button primary" type="submit">Apply filters</button><button className="button outline" type="button" onClick={clearFilters}>Clear</button></div>
        </form>
        {loading ? <div className="loading-state"><span className="spinner" />Loading all bookings...</div> : data?.bookings.length ? (
          <>
            <div className="admin-booking-table-wrap">
              <table className="admin-booking-table">
                <thead><tr><th>Reference</th><th>Customer</th><th>Event</th><th>Booked on</th><th>Tickets</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>{data.bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td data-label="Reference"><span className="booking-reference">BK-{booking.id}</span></td>
                    <td data-label="Customer"><strong>{booking.customer_name}</strong><span className="table-secondary">{booking.customer_email}</span></td>
                    <td data-label="Event"><strong>{booking.event_name}</strong><span className="table-secondary">{booking.event_code} · {booking.venue}</span></td>
                    <td data-label="Booked on">{formatDate(booking.booked_at)}</td>
                    <td data-label="Tickets">{booking.tickets}</td>
                    <td data-label="Total"><strong>{formatCurrency(booking.total_price)}</strong></td>
                    <td data-label="Status"><span className={`status ${booking.status.toLowerCase()}`}>{booking.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="admin-pagination">
              <span>Showing {rangeStart}–{rangeEnd} of {data.total} bookings</span>
              <div><button className="button outline" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {Math.max(totalPages, 1)}</span><button className="button outline" type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div>
            </div>
          </>
        ) : !error ? (
          <section className="empty-state"><span className="material-symbols-outlined">receipt_long</span><h3>No bookings found</h3><p>Bookings matching these filters will appear here.</p>{Object.values(filters).some(Boolean) && <button className="button outline" type="button" onClick={clearFilters}>Clear filters</button>}</section>
        ) : null}
      </section>
    </main>
  );
}

function AdminPage({ auth }: Readonly<{ auth: AuthState }>) {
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
      if (typeof editor === "object" && editor) await api.updateEvent(editor.id, input, auth.token);
      else await api.createEvent(input, auth.token);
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

  const availableSeats = events.reduce((sum, event) => sum + event.available_seats, 0);
  return (
    <main className="admin-main">
      <AdminSidebar active="events" />
      <section className="admin-content">
        <div className="admin-heading"><div><h1>Events Management</h1><p>Create events, adjust seat inventory, and monitor bookings.</p></div><button className="button primary" type="button" onClick={() => setEditor("new")}><span className="material-symbols-outlined">add</span>Create event</button></div>
        {error && <div className="error-banner standalone" role="alert"><span className="material-symbols-outlined">error</span><span>{error}</span></div>}
        <div className="stats-grid">
          <article><div><span>Total events</span><span className="material-symbols-outlined">event</span></div><strong>{events.length}</strong><small>{events.length ? "Live inventory" : "No events yet"}</small></article>
          <article><div><span>Seats available</span><span className="material-symbols-outlined">event_seat</span></div><strong>{availableSeats.toLocaleString()}</strong><small>Across active events</small></article>
          <article><div><span>Event management</span><span className="material-symbols-outlined">confirmation_number</span></div><strong>{events.filter((event) => event.available_seats > 0).length}</strong><small>Active events</small></article>
        </div>
        {loading ? <div className="loading-state"><span className="spinner" />Loading inventory...</div> : (
          <div className="admin-cards">
            {events.map((event) => (
              <article className="admin-event-card" key={event.id}>
                <div className="admin-card-heading"><div><small>{event.event_code}</small><h2>{event.name}</h2><p>{event.venue} · {formatDate(event.date_time, false)}</p></div><span className={`category-badge ${categoryClass(event.category)}`}>{event.category}</span></div>
                <div className="admin-card-facts"><strong>{formatCurrency(event.ticket_price)}</strong><span className={event.available_seats <= 3 ? "seat-badge warning" : "seat-badge available"}>{event.available_seats} seats</span></div>
                <div className="admin-card-actions"><button type="button" onClick={() => setSeatsEvent(event)}>Add seats</button><button type="button" onClick={() => setEditor(event)}>Edit</button><button className="danger-link" type="button" onClick={() => setDeleteEvent(event)}>Delete</button></div>
              </article>
            ))}
            {!events.length && <section className="empty-state"><span className="material-symbols-outlined">event</span><h3>No events in inventory</h3><button className="button primary" type="button" onClick={() => setEditor("new")}>Create the first event</button></section>}
          </div>
        )}
      </section>
      {editor && <EventEditor event={typeof editor === "object" ? editor : null} onClose={() => setEditor(null)} onSave={(input) => void saveEvent(input)} />}
      {seatsEvent && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSeatsEvent(null)}><section className="modal-card small" role="dialog" aria-modal="true"><h2>Add seats</h2><p>Increase capacity for {seatsEvent.name}.</p><label className="field"><span>Additional seats</span><input type="number" min="1" value={extraSeats} onChange={(event) => setExtraSeats(Number(event.target.value))} /></label><footer><button className="button outline" type="button" onClick={() => setSeatsEvent(null)}>Cancel</button><button className="button primary" type="button" onClick={() => void addSeats()} disabled={extraSeats < 1}>Add seats</button></footer></section></div>}
      {deleteEvent && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteEvent(null)}><section className="modal-card small" role="alertdialog" aria-modal="true"><h2>Delete event?</h2><p>This will permanently remove {deleteEvent.name}.</p><footer><button className="button outline" type="button" onClick={() => setDeleteEvent(null)}>Cancel</button><button className="button danger" type="button" onClick={() => void removeEvent(deleteEvent)}>Delete event</button></footer></section></div>}
    </main>
  );
}

function EventEditor({ event, onClose, onSave }: Readonly<{ event: Event | null; onClose: () => void; onSave: (input: EventInput) => void }>) {
  const [eventCode, setEventCode] = useState(event?.event_code ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState(event?.category ?? "Concert");
  const [dateTime, setDateTime] = useState(event ? eventDateTimeLocal(event.date_time) : "");
  const [price, setPrice] = useState(event ? Number(event.ticket_price) : 85);
  const [seats, setSeats] = useState(event?.total_seats ?? 250);

  function submit(formEvent: FormEvent) {
    formEvent.preventDefault();
    onSave({ event_code: eventCode, name, venue, category, date_time: dateTime ? new Date(dateTime).toISOString() : "", ticket_price: price, total_seats: seats });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card event-editor" role="dialog" aria-modal="true" aria-labelledby="event-editor-title">
        <header><h2 id="event-editor-title">{event ? "Edit event" : "Create event"}</h2><button className="icon-button" type="button" aria-label="Close" onClick={onClose}><span className="material-symbols-outlined">close</span></button></header>
        <form onSubmit={submit}>
          <label className="field span-two"><span>Event code</span><input type="text" value={eventCode} onChange={(formEvent) => setEventCode(formEvent.target.value)} required /></label>
          <label className="field span-two"><span>Event name</span><input type="text" value={name} onChange={(formEvent) => setName(formEvent.target.value)} required /></label>
          <label className="field"><span>Venue</span><input type="text" value={venue} onChange={(formEvent) => setVenue(formEvent.target.value)} required /></label>
          <label className="field"><span>Category</span><select value={category} onChange={(formEvent) => setCategory(formEvent.target.value)}><option>Concert</option><option>Conference</option><option>Sports</option><option>Theatre</option></select></label>
          <label className="field span-two"><span>Date &amp; time</span><input type="datetime-local" value={dateTime} onChange={(formEvent) => setDateTime(formEvent.target.value)} required /></label>
          <label className="field"><span>Ticket price (INR)</span><input type="number" min="0" step="0.01" value={price} onChange={(formEvent) => setPrice(Number(formEvent.target.value))} required /></label>
          <label className="field"><span>Seats</span><input type="number" min="1" value={seats} onChange={(formEvent) => setSeats(Number(formEvent.target.value))} required /></label>
          <footer className="span-two"><button className="button outline" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit">Save event</button></footer>
        </form>
      </section>
    </div>
  );
}

function eventDateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function ErrorPage({ mode }: Readonly<{ mode: "404" | "403" }>) {
  const isForbidden = mode === "403";
  return (
    <main className="error-main">
      <section className="error-card"><span className="material-symbols-outlined">{isForbidden ? "no_accounts" : "confirmation_number"}</span><span className="error-code">{isForbidden ? "403" : "404"}</span><h1>{isForbidden ? "Access denied" : "Page not found"}</h1><p>{isForbidden ? "Your account does not have permission to view this page." : "The page you are looking for does not exist or has moved."}</p><Link className="button primary" to="/events">Back to events</Link></section>
    </main>
  );
}
