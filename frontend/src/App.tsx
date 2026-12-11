import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Brand } from "./components/Brand";
import { AdminSidebar } from "./components/AdminSidebar";
import {
  api,
  ApiError,
  type Event,
  type EventInput,
  type User,
} from "./api";
import { AdminBookingsPage } from "./pages/admin/AdminBookingsPage";
import { BookingConfirmationPage } from "./pages/bookings/BookingConfirmationPage";
import { BookingsPage } from "./pages/bookings/BookingsPage";
import { EventDetailsPage } from "./pages/events/EventDetailsPage";
import { EventsPage } from "./pages/events/EventsPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import type { AuthState } from "./types/auth";
import { formatCurrency } from "./utils/formatCurrency";
import { categoryClass, errorMessage, formatDate } from "./utils/presentation";

const TOKEN_KEY = "gather.access-token";
const USER_KEY = "gather.user";

function readSavedAuth(): AuthState {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    return token && user ? { token, user: JSON.parse(user) as User } : null;
  } catch {
    return null;
  }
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
