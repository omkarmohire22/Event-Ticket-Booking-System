import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AppShell } from "../components/layout/AppShell";
import { ErrorPage } from "../components/ErrorPage";
import { RouteErrorBoundary } from "../components/RouteErrorBoundary";
import { AdminBookingsPage } from "../pages/admin/AdminBookingsPage";
import { AdminEventsPage } from "../pages/admin/AdminEventsPage";
import { BookingConfirmationPage } from "../pages/bookings/BookingConfirmationPage";
import { BookingsPage } from "../pages/bookings/BookingsPage";
import { EventDetailsPage } from "../pages/events/EventDetailsPage";
import { EventsPage } from "../pages/events/EventsPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { useAuth } from "../context/AuthContext";
import { AdminRoute } from "./AdminRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RouteDocumentTitle } from "./RouteDocumentTitle";
import { api } from "../api";

export default function AppRoutes() {
  const { auth, sessionExpired, setAuth, logout } = useAuth();
  function handleLogout() {
    if (auth) void api.logout(auth.token).catch(() => undefined);
    logout();
    window.location.assign("/login");
  }

  return (
    <BrowserRouter>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <RouteDocumentTitle />
      <RouteErrorBoundary>
      <Routes>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route
          path="/login"
          element={
            <LoginPage
              auth={auth}
              setAuth={setAuth}
              sessionExpired={sessionExpired}
            />
          }
        />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<Navigate to="/forgot-password" replace />} />
        <Route
          path="/events"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <EventsPage auth={auth} />
            </AppShell>
          }
        />
        <Route
          path="/events/:eventId"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <EventDetailsPage auth={auth} />
            </AppShell>
          }
        />
        <Route
          path="/bookings"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <ProtectedRoute auth={auth}>
                <BookingsPage auth={auth} />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/booking-confirmation"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <ProtectedRoute auth={auth}>
                <BookingConfirmationPage auth={auth} />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/admin"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <AdminRoute auth={auth}>
                <AdminEventsPage auth={auth} />
              </AdminRoute>
            </AppShell>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <AdminRoute auth={auth}>
                <AdminBookingsPage auth={auth} />
              </AdminRoute>
            </AppShell>
          }
        />
        <Route
          path="/forbidden"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <ErrorPage mode="403" />
            </AppShell>
          }
        />
        <Route
          path="*"
          element={
            <AppShell auth={auth} onLogout={handleLogout}>
              <ErrorPage mode="404" />
            </AppShell>
          }
        />
      </Routes>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
}
