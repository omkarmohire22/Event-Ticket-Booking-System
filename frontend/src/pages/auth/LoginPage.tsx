import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { api } from "../../api";
import { BrandPanel } from "../../components/Brand";
import type { AuthState } from "../../types/auth";
import { errorMessage } from "../../utils/presentation";

type LoginPageProps = Readonly<{
  auth: AuthState;
  setAuth: (auth: AuthState) => void;
  sessionExpired?: boolean;
}>;

export function LoginPage({
  auth,
  setAuth,
  sessionExpired = false,
}: LoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (auth) {
    return (
      <Navigate
        to={auth.user.role === "ADMIN" ? "/admin" : "/events"}
        replace
      />
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setEmailError("");
    setPasswordError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Enter a valid email address.");
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setPasswordError("Enter your password.");
      passwordRef.current?.focus();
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
      <main className="auth-form-panel" id="main-content">
        <form className="auth-card" noValidate onSubmit={submit}>
          <header>
            <h2>Welcome back</h2>
            <p>Log in to browse upcoming events and manage your tickets.</p>
          </header>
          {sessionExpired && (
            <p className="session-expired" role="status">
              Your session expired. Please log in again.
            </p>
          )}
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
                ref={emailRef}
                type="email"
                value={email}
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "login-email-error" : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailError("");
                }}
                onBlur={() =>
                  setEmailError(
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                      ? ""
                      : "Enter a valid email address.",
                  )
                }
                placeholder="you@example.com"
                required
              />
            </div>
            {emailError && (
              <span
                className="field-error"
                id="login-email-error"
                role="alert"
              >
                {emailError}
              </span>
            )}
          </label>
          <label className="field">
            <div className="field-label-row">
              <span>Password</span>
            </div>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input
                ref={passwordRef}
                type={showPassword ? "text" : "password"}
                value={password}
                autoComplete="current-password"
                aria-invalid={Boolean(passwordError)}
                aria-describedby={
                  passwordError ? "login-password-error" : undefined
                }
                onChange={(event) => {
                  setPassword(event.target.value);
                  setPasswordError("");
                }}
                onBlur={() =>
                  setPasswordError(password ? "" : "Enter your password.")
                }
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
            {passwordError && (
              <span
                className="field-error"
                id="login-password-error"
                role="alert"
              >
                {passwordError}
              </span>
            )}
          </label>
          <button className="button primary full" type="submit" disabled={busy}>
            {busy ? "Logging in..." : "Log in"}
          </button>
          <div className="auth-secondary-actions">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <footer>
            New to TicketNest? <Link to="/register">Create an account</Link>
          </footer>
        </form>
      </main>
    </div>
  );
}
