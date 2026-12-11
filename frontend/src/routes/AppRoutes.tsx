import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AppShell } from "../components/layout/AppShell";
import { ErrorPage } from "../components/ErrorPage";
import { AdminBookingsPage } from "../pages/admin/AdminBookingsPage";
import { AdminEventsPage } from "../pages/admin/AdminEventsPage";
import { BookingConfirmationPage } from "../pages/bookings/BookingConfirmationPage";
import { BookingsPage } from "../pages/bookings/BookingsPage";
import { EventDetailsPage } from "../pages/events/EventDetailsPage";
import { EventsPage } from "../pages/events/EventsPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { useAuth } from "../context/AuthContext";
import { AdminRoute } from "./AdminRoute";
import { ProtectedRoute } from "./ProtectedRoute";

export default function AppRoutes() {
  const { auth, setAuth, logout } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route
          path="/login"
          element={<LoginPage auth={auth} setAuth={setAuth} />}
        />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/events"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ProtectedRoute auth={auth}>
                <EventsPage auth={auth} />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/events/:eventId"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ProtectedRoute auth={auth}>
                <EventDetailsPage auth={auth} />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/bookings"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ProtectedRoute auth={auth}>
                <BookingsPage auth={auth} />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/booking-confirmation"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ProtectedRoute auth={auth}>
                <BookingConfirmationPage />
              </ProtectedRoute>
            </AppShell>
          }
        />
        <Route
          path="/admin"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <AdminRoute auth={auth}>
                <AdminEventsPage auth={auth} />
              </AdminRoute>
            </AppShell>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <AdminRoute auth={auth}>
                <AdminBookingsPage auth={auth} />
              </AdminRoute>
            </AppShell>
          }
        />
        <Route
          path="/forbidden"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ErrorPage mode="403" />
            </AppShell>
          }
        />
        <Route
          path="*"
          element={
            <AppShell auth={auth} onLogout={logout}>
              <ErrorPage mode="404" />
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
