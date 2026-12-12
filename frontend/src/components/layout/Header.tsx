import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { Brand } from "../Brand";
import type { AuthState } from "../../types/auth";

type HeaderProps = Readonly<{
  auth: AuthState;
  onLogout: () => void;
}>;

export function Header({ auth, onLogout }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const isAdmin = auth?.user.role === "ADMIN";
  const initials =
    auth?.user.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "EV";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            <Link
              className={
                location.pathname.startsWith("/events")
                  ? "nav-item active"
                  : "nav-item"
              }
              to="/events"
            >
              Events
            </Link>
            <Link
              className={
                location.pathname === "/bookings"
                  ? "nav-item active"
                  : "nav-item"
              }
              to="/bookings"
            >
              My Bookings
            </Link>
            {isAdmin && (
              <Link
                className={
                  location.pathname.startsWith("/admin")
                    ? "nav-item active"
                    : "nav-item"
                }
                to="/admin"
              >
                <span className="material-symbols-outlined">
                  admin_panel_settings
                </span>
                Admin
              </Link>
            )}
          </nav>
        </div>
        <button
          className="mobile-menu-button"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="material-symbols-outlined">
            {menuOpen ? "close" : "menu"}
          </span>
        </button>
        {auth ? (
          <div className="account">
            <span className="avatar">{initials}</span>
            <span className="account-name">{auth.user.name}</span>
            <button
              className="icon-button logout-button"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLogout();
              }}
              aria-label="Log out"
            >
              <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        ) : (
          <Link className="button primary compact" to="/login">
            Log in
          </Link>
        )}
      </div>
      <nav
        id="mobile-navigation"
        className="mobile-drawer"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        <Link to="/events" onClick={() => setMenuOpen(false)}>
          Events
        </Link>
        <Link to="/bookings" onClick={() => setMenuOpen(false)}>
          My Bookings
        </Link>
        {isAdmin && (
          <Link to="/admin" onClick={() => setMenuOpen(false)}>
            Admin
          </Link>
        )}
        {auth ? (
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onLogout();
            }}
          >
            Logout ({auth.user.name})
          </button>
        ) : (
          <Link to="/login" onClick={() => setMenuOpen(false)}>
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
