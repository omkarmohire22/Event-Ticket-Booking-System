import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api } from "../../api";
import { BrandPanel } from "../../components/Brand";
import { errorMessage } from "../../utils/presentation";

export function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Use at least 8 characters with one uppercase letter and one number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api.register({ name, email, password });
      navigate("/login", { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <BrandPanel mode="register" />
      <main className="auth-form-panel">
        <form className="auth-card register-card" onSubmit={submit}>
          <header>
            <h2>Create account</h2>
            <p>Join TicketNest to book concerts, conferences, sports, and theatre.</p>
          </header>
          {error && (
            <div className="error-banner" role="alert">
              <span className="material-symbols-outlined">error</span>
              <div>
                <strong>Please review your details</strong>
                <span>{error}</span>
              </div>
            </div>
          )}
          <label className="field">
            <span>Full name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              required
            />
          </label>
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
            <span>Password</span>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label="Show password"
                onClick={() => setShowPassword((show) => !show)}
              >
                <span className="material-symbols-outlined">visibility</span>
              </button>
            </div>
            <span className="field-hint">
              Strong password: at least 8 characters, 1 uppercase, 1 number.
            </span>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>
          <button className="button primary full" type="submit" disabled={busy}>
            {busy ? "Creating account..." : "Create account"}
          </button>
          <footer>
            Already have an account? <Link to="/login">Log in</Link>
          </footer>
        </form>
      </main>
    </div>
  );
}
