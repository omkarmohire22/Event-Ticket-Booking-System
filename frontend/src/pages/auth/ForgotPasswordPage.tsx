import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api";
import { BrandPanel } from "../../components/Brand";
import { errorMessage } from "../../utils/presentation";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const response = await api.requestPasswordReset(email);
      setMessage(response.message);
      setCodeSent(true);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.resetPassword(
        email,
        verificationCode,
        newPassword,
      );
      setMessage(response.message);
      setNewPassword("");
      setConfirmPassword("");
      setVerificationCode("");
      setCompleted(true);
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
        {completed ? (
          <section className="auth-card">
            <header>
              <h2>Password updated</h2>
              <p>{message}</p>
            </header>
            <footer><Link to="/login">Back to login</Link></footer>
          </section>
        ) : (
          <form
            className="auth-card"
            noValidate
            onSubmit={codeSent ? submitReset : requestCode}
          >
            <header>
              <h2>Forgot password?</h2>
              <p>
                We’ll email a one-time verification code to your account. Enter
                that code and choose a new password.
              </p>
            </header>
            {error && (
              <div className="error-banner" role="alert">
                <span>{error}</span>
              </div>
            )}
            {message && (
              <div className="success-banner" role="status">
                <span>{message}</span>
              </div>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                readOnly={codeSent}
                required
              />
            </label>
            {codeSent && (
              <>
                <label className="field">
                  <span>Email verification code</span>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(event) =>
                      setVerificationCode(
                        event.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    minLength={6}
                    maxLength={6}
                    required
                  />
                </label>
                <label className="field">
                  <span>New password</span>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                  />
                </label>
                <label className="field">
                  <span>Confirm new password</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </label>
              </>
            )}
            <button className="button primary full" type="submit" disabled={busy}>
              {busy
                ? codeSent
                  ? "Updating..."
                  : "Sending..."
                : codeSent
                  ? "Update password"
                  : "Send verification code"}
            </button>
            <footer>
              <Link to="/login">Back to login</Link>
            </footer>
          </form>
        )}
      </main>
    </div>
  );
}
