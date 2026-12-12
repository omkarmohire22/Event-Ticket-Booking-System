import { Link } from "react-router-dom";

type ErrorPageProps = Readonly<{
  mode: "404" | "403" | "500";
  onRetry?: () => void;
}>;

export function ErrorPage({ mode, onRetry }: ErrorPageProps) {
  const isForbidden = mode === "403";
  const isFailure = mode === "500";
  return (
    <main className="error-main" id="main-content">
      <section className="error-card">
        <span className="material-symbols-outlined">
          {isForbidden
            ? "no_accounts"
            : isFailure
              ? "error"
              : "confirmation_number"}
        </span>
        <span className="error-code">
          {isForbidden ? "403" : isFailure ? "500" : "404"}
        </span>
        <h1>
          {isForbidden
            ? "Access denied"
            : isFailure
              ? "Something went wrong"
              : "Page not found"}
        </h1>
        <p>
          {isForbidden
            ? "Your account does not have permission to view this page."
            : isFailure
              ? "This page could not be displayed. Please return to events and try again."
              : "The page you are looking for does not exist or has moved."}
        </p>
        {isFailure ? (
          <button className="button primary" type="button" onClick={onRetry}>
            Reload page
          </button>
        ) : (
          <Link className="button primary" to="/events">
            Back to events
          </Link>
        )}
      </section>
    </main>
  );
}
