import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { api } from "../../api";
import { BrandPanel } from "../../components/Brand";
import type { AuthState } from "../../types/auth";
import { errorMessage } from "../../utils/presentation";

type LoginPageProps = Readonly<{
  auth: AuthState;
  setAuth: (auth: AuthState) => void;
}>;

export function LoginPage({ auth, setAuth }: LoginPageProps) {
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
      navigate(response.user.role === "ADMIN" ? "/admin" : "/events", {
        replace: true,
      });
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
          <header>
            <h2>Welcome back</h2>
            <p>Log in to browse upcoming events and manage your tickets.</p>
          </header>
          {error && (
            <div className="error-banner" role="alert">
              <span className="material-symbols-outlined">error</span>
              <div>
                <strong>Invalid email or password</strong>
                <span>{error}</span>
              </div>
            </div>
          )}
          <label className="field">
            <span>Email address</span>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">mail</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
          </label>
          <label className="field">
            <div className="field-label-row">
              <span>Password</span>
            </div>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((show) => !show)}
              >
                <span className="material-symbols-outlined">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </label>
          <button className="button primary full" type="submit" disabled={busy}>
            {busy ? "Logging in..." : "Log in"}
          </button>
          <footer>
            New to TicketNest? <Link to="/register">Create an account</Link>
          </footer>
        </form>
      </main>
    </div>
  );
}
