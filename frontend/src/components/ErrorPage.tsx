import { Link } from "react-router-dom";

type ErrorPageProps = Readonly<{ mode: "404" | "403" }>;

export function ErrorPage({ mode }: ErrorPageProps) {
  const isForbidden = mode === "403";
  return (
    <main className="error-main">
      <section className="error-card">
        <span className="material-symbols-outlined">
          {isForbidden ? "no_accounts" : "confirmation_number"}
        </span>
        <span className="error-code">{isForbidden ? "403" : "404"}</span>
        <h1>{isForbidden ? "Access denied" : "Page not found"}</h1>
        <p>
          {isForbidden
            ? "Your account does not have permission to view this page."
            : "The page you are looking for does not exist or has moved."}
        </p>
        <Link className="button primary" to="/events">
          Back to events
        </Link>
      </section>
    </main>
  );
}
