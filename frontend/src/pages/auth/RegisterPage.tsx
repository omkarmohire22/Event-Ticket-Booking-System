import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api } from "../../api";
import { BrandPanel } from "../../components/Brand";
import { errorMessage } from "../../utils/presentation";

type RegistrationField = "name" | "email" | "password" | "confirmPassword";

export function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RegistrationField, string>>
  >({});
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  function getFieldError(field: RegistrationField) {
    if (field === "name" && name.trim().length < 2) {
      return "Enter your full name.";
    }
    if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Enter a valid email address.";
    }
    if (
      field === "password" &&
      (password.length < 8 ||
        password.length > 128 ||
        !/[a-z]/.test(password) ||
        !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^a-zA-Z0-9]/.test(password))
    ) {
      return "Use 8 to 128 characters with at least one lowercase letter, one uppercase letter, one number, and one special character.";
    }
    if (field === "confirmPassword" && password !== confirmPassword) {
      return "Passwords do not match.";
    }
    return "";
  }

  function focusField(field: RegistrationField) {
    const refs = {
      name: nameRef,
      email: emailRef,
      password: passwordRef,
      confirmPassword: confirmPasswordRef,
    };
    refs[field].current?.focus();
  }

  function validateField(field: RegistrationField) {
    setFieldErrors((current) => ({ ...current, [field]: getFieldError(field) }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    for (const field of [
      "name",
      "email",
      "password",
      "confirmPassword",
    ] as const) {
      const fieldError = getFieldError(field);
      if (fieldError) {
        setFieldErrors({ [field]: fieldError });
        focusField(field);
        return;
      }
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

  const passwordRequirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    {
      label: "No more than 128 characters",
      met: password.length > 0 && password.length <= 128,
    },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^a-zA-Z0-9]/.test(password) },
  ];

  return (
    <div className="auth-layout">
      <BrandPanel mode="register" />
      <main className="auth-form-panel" id="main-content">
        <form className="auth-card register-card" noValidate onSubmit={submit}>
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
              ref={nameRef}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => validateField("name")}
              autoComplete="name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
              placeholder="Enter your full name"
              required
            />
            {fieldErrors.name && (
              <span className="field-error" id="register-name-error" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </label>
          <label className="field">
            <span>Email address</span>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">mail</span>
              <input
                ref={emailRef}
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldErrors((current) => ({ ...current, email: "" }));
                }}
                onBlur={() => validateField("email")}
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                placeholder="you@example.com"
                required
              />
            </div>
            {fieldErrors.email && (
              <span className="field-error" id="register-email-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </label>
          <div className="field">
            <label htmlFor="register-password">Password</label>
            <div className="input-with-icon">
              <span className="material-symbols-outlined">lock</span>
              <input
                id="register-password"
                ref={passwordRef}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setFieldErrors((current) => ({
                    ...current,
                    password: "",
                    confirmPassword: "",
                  }));
                }}
                onBlur={() => validateField("password")}
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={`${fieldErrors.password ? "register-password-error " : ""}password-requirements`}
                placeholder="At least 8 characters"
                required
                minLength={8}
                maxLength={128}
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
            {fieldErrors.password && (
              <span
                className="field-error"
                id="register-password-error"
                role="alert"
              >
                {fieldErrors.password}
              </span>
            )}
            <span className="field-hint">
              Use 8–128 characters with lowercase, uppercase, a number, and a
              special character.
            </span>
            <ul
              className="password-checklist"
              id="password-requirements"
              aria-label="Password requirements"
            >
              {passwordRequirements.map(({ label, met }) => (
                <li key={label}>
                  <span
                    className={met ? "requirement-met" : "requirement-unmet"}
                    aria-label={`${label}: ${met ? "met" : "not met"}`}
                  >
                    {met ? "✓" : "○"}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <label className="field">
            <span>Confirm password</span>
            <input
              ref={confirmPasswordRef}
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  confirmPassword: "",
                }));
              }}
              onBlur={() => validateField("confirmPassword")}
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "register-confirm-password-error"
                  : undefined
              }
              required
            />
            {fieldErrors.confirmPassword && (
              <span
                className="field-error"
                id="register-confirm-password-error"
                role="alert"
              >
                {fieldErrors.confirmPassword}
              </span>
            )}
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
