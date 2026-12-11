import { useEffect, useState, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Brand } from "./components/Brand";
import { ErrorPage } from "./components/ErrorPage";
import {
  api,
  ApiError,
  type User,
} from "./api";
import { AdminBookingsPage } from "./pages/admin/AdminBookingsPage";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage";
import { BookingConfirmationPage } from "./pages/bookings/BookingConfirmationPage";
import { BookingsPage } from "./pages/bookings/BookingsPage";
import { EventDetailsPage } from "./pages/events/EventDetailsPage";
import { EventsPage } from "./pages/events/EventsPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import type { AuthState } from "./types/auth";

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
        <Route path="/admin" element={<AppShell auth={auth} onLogout={logout}><AdminRoute auth={auth}><AdminEventsPage auth={auth} /></AdminRoute></AppShell>} />
        <Route path="/admin/bookings" element={<AppShell auth={auth} onLogout={logout}><AdminRoute auth={auth}><AdminBookingsPage auth={auth} /></AdminRoute></AppShell>} />
        <Route path="/forbidden" element={<AppShell auth={auth} onLogout={logout}><ErrorPage mode="403" /></AppShell>} />
        <Route path="*" element={<AppShell auth={auth} onLogout={logout}><ErrorPage mode="404" /></AppShell>} />
      </Routes>
    </BrowserRouter>
  );
}

