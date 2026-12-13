import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function RouteDocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    let page = "TicketNest";
    if (pathname === "/login") page = "Log in";
    else if (pathname === "/register") page = "Create account";
    else if (pathname === "/forgot-password") page = "Forgot password";
    else if (pathname === "/events") page = "Events";
    else if (pathname.startsWith("/events/")) page = "Event details";
    else if (pathname === "/bookings") page = "My Bookings";
    else if (pathname === "/booking-confirmation") page = "Booking confirmed";
    else if (pathname === "/admin") page = "Admin events";
    else if (pathname === "/admin/bookings") page = "Admin bookings";
    else if (pathname === "/forbidden") page = "Access denied";
    else if (pathname !== "/") page = "Page not found";
    document.title = `${page} | TicketNest`;
  }, [pathname]);

  return null;
}
