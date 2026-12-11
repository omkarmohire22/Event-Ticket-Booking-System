import { Link } from "react-router-dom";

type AdminSidebarProps = Readonly<{
  active: "events" | "bookings";
}>;

export function AdminSidebar({ active }: AdminSidebarProps) {
  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <Link
        className={active === "events" ? "active" : ""}
        to="/admin"
        aria-current={active === "events" ? "page" : undefined}
      >
        <span className="material-symbols-outlined">event</span>
        Events inventory
      </Link>
      <Link
        className={active === "bookings" ? "active" : ""}
        to="/admin/bookings"
        aria-current={active === "bookings" ? "page" : undefined}
      >
        <span className="material-symbols-outlined">receipt_long</span>
        Bookings &amp; sales
      </Link>
    </aside>
  );
}
