import { useState, type FormEvent } from "react";
import {
  HeartHandshake,
  LogIn,
  LogOut,
  Pill,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { isValidPhone, normalizePhone, ROLE_LABELS, type Role } from "./authClient";
import { useAuth } from "./AuthProvider";
import "./auth.css";

interface AuthAccessProps {
  hint?: string;
}

export function AuthAccess({ hint }: AuthAccessProps) {
  const { user, signIn, signUp, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<Role>("pharmacist");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const openTab = (next: "login" | "signup") => {
    setTab(next);
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = normalizePhone(phone);
    if (!isValidPhone(digits)) {
      setError("Enter a phone number with 10 to 15 digits.");
      return;
    }
    setBusy(true);
    try {
      if (tab === "signup") {
        await signUp({ name: name.trim(), phone: digits, password, role });
      } else {
        await signIn({ phone: digits, password });
      }
      setOpen(false);
      setName("");
      setPhone("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div className="auth-chip" aria-label="Signed-in staff account">
        <span className={`auth-chip-role auth-chip-role--${user.role}`}>
          {user.role === "pharmacist" ? (
            <Pill size={14} aria-hidden="true" />
          ) : (
            <HeartHandshake size={14} aria-hidden="true" />
          )}
          {ROLE_LABELS[user.role]}
        </span>
        <span className="auth-chip-name">{user.name}</span>
        <button
          type="button"
          className="auth-btn auth-btn--ghost"
          onClick={signOut}
        >
          <LogOut size={15} aria-hidden="true" />
          Log out
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="auth-actions">
        {hint && <span className="auth-hint-text">{hint}</span>}
        <button
          type="button"
          className="auth-btn auth-btn--ghost"
          onClick={() => openTab("login")}
        >
          <LogIn size={15} aria-hidden="true" />
          Log in
        </button>
        <button
          type="button"
          className="auth-btn auth-btn--primary"
          onClick={() => openTab("signup")}
        >
          <UserPlus size={15} aria-hidden="true" />
          Sign up
        </button>
      </div>

      {open && (
        <div className="auth-backdrop" role="dialog" aria-modal="true">
          <div className="auth-modal">
            <div className="auth-modal-head">
              <div className="auth-modal-title-wrap">
                <ShieldCheck size={20} color="#0284c7" aria-hidden="true" />
                <div>
                  <h2>Pharmacist &amp; Caregiver Access</h2>
                  <p>
                    Patients view medicines without logging in. Staff sign in to
                    upload or approve.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="auth-close"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${tab === "login" ? "auth-tab--active" : ""}`}
                onClick={() => {
                  setTab("login");
                  setError(null);
                }}
              >
                Log in (Existing)
              </button>
              <button
                type="button"
                className={`auth-tab ${tab === "signup" ? "auth-tab--active" : ""}`}
                onClick={() => {
                  setTab("signup");
                  setError(null);
                }}
              >
                Sign up (New user)
              </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {tab === "signup" && (
                <>
                  <div className="auth-field">
                    <label>Role</label>
                    <div className="auth-role-grid">
                      <button
                        type="button"
                        className={`auth-role-card ${
                          role === "pharmacist" ? "auth-role-card--active" : ""
                        }`}
                        onClick={() => setRole("pharmacist")}
                      >
                        <strong>Pharmacist</strong>
                        <span>Upload, verify &amp; approve prescriptions</span>
                      </button>
                      <button
                        type="button"
                        className={`auth-role-card ${
                          role === "caregiver" ? "auth-role-card--active" : ""
                        }`}
                        onClick={() => setRole("caregiver")}
                      >
                        <strong>Caregiver</strong>
                        <span>Upload &amp; edit draft details</span>
                      </button>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-name">Full Name</label>
                    <input
                      id="auth-name"
                      type="text"
                      className="auth-input"
                      placeholder="e.g. Dr. Priya Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              <div className="auth-field">
                <label htmlFor="auth-phone">Phone Number</label>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="tel"
                  className="auth-input"
                  placeholder="10 to 15 digits"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="auth-pass">Password</label>
                <input
                  id="auth-pass"
                  type="password"
                  className="auth-input"
                  placeholder={tab === "signup" ? "At least 6 characters" : "Password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={tab === "signup" ? 6 : 1}
                />
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="auth-submit" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : tab === "signup"
                    ? `Create ${ROLE_LABELS[role]} Account`
                    : "Log in"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
