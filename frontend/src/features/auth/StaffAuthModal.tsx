import React, { useEffect, useState } from "react";
import {
  HeartHandshake,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useLanguage } from "../i18n";
import { loginStaff, signupStaff } from "../prescription/api";
import type { StaffRole, UserPublic } from "../prescription/types";
import "./StaffAuthModal.css";

interface StaffAuthModalProps {
  isOpen: boolean;
  initialMode: "login" | "signup";
  initialRole?: StaffRole;
  useLocalDemo: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserPublic) => void;
}

export const StaffAuthModal: React.FC<StaffAuthModalProps> = ({
  isOpen,
  initialMode,
  initialRole = "pharmacist",
  useLocalDemo,
  onClose,
  onAuthenticated,
}) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<StaffRole>(initialRole);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRole(initialRole);
      setError(null);
    }
  }, [initialMode, initialRole, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setError(t.auth.invalidPhone);
      return;
    }

    if (mode === "signup") {
      if (name.trim().length < 2) {
        setError(t.auth.invalidName);
        return;
      }
      if (password.length < 8) {
        setError(t.auth.invalidPassword);
        return;
      }
    } else if (!password) {
      setError(t.auth.enterPassword);
      return;
    }

    setIsSubmitting(true);
    try {
      const auth =
        mode === "signup"
          ? await signupStaff(
              { name: name.trim(), phone: digits, password, role },
              useLocalDemo
            )
          : await loginStaff({ phone: digits, password }, useLocalDemo);
      onAuthenticated(auth.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="pd-auth-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pd-auth-dialog">
        <div className="pd-auth-header">
          <h2 id="staff-auth-title">
            {mode === "signup" ? (
              <UserPlus size={19} aria-hidden="true" />
            ) : (
              <LogIn size={19} aria-hidden="true" />
            )}
            {mode === "signup" ? t.auth.signupTitle : t.auth.loginTitle}
          </h2>
          <button
            type="button"
            className="pd-auth-close"
            onClick={onClose}
            aria-label={t.common.close}
          >
            <X size={18} />
          </button>
        </div>

        <div className="pd-auth-body">
          <div className="pd-auth-tabs" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`pd-auth-tab ${
                mode === "login" ? "pd-auth-tab--active" : ""
              }`}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
            >
              {t.auth.loginTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`pd-auth-tab ${
                mode === "signup" ? "pd-auth-tab--active" : ""
              }`}
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
            >
              {t.auth.signupTab}
            </button>
          </div>

          {useLocalDemo && (
            <div className="pd-alert pd-alert--warning">
              <span>{t.auth.localDemoAccounts}</span>
            </div>
          )}

          {error && (
            <div className="pd-alert pd-alert--error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form className="pd-auth-form" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <>
                <div className="pd-field">
                  <label className="pd-label">{t.auth.roleLabel} *</label>
                  <div className="pd-role-grid">
                    <button
                      type="button"
                      className={`pd-role-card ${
                        role === "pharmacist" ? "pd-role-card--selected" : ""
                      }`}
                      onClick={() => setRole("pharmacist")}
                    >
                      <span className="pd-role-title">
                        <ShieldCheck size={16} color="#0D9488" aria-hidden="true" />
                        {t.common.pharmacist}
                      </span>
                      <span className="pd-role-desc">
                        {t.auth.pharmacistRoleSub}
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`pd-role-card ${
                        role === "caregiver" ? "pd-role-card--selected" : ""
                      }`}
                      onClick={() => setRole("caregiver")}
                    >
                      <span className="pd-role-title">
                        <HeartHandshake size={16} color="#12304A" aria-hidden="true" />
                        {t.common.caregiver}
                      </span>
                      <span className="pd-role-desc">
                        {t.auth.caregiverRoleSub}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pd-field">
                  <label className="pd-label" htmlFor="staff-auth-name">
                    {t.auth.fullNameLabel} *
                  </label>
                  <input
                    id="staff-auth-name"
                    type="text"
                    className="pd-auth-input"
                    placeholder={t.auth.fullNamePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              </>
            )}

            <div className="pd-field">
              <label className="pd-label" htmlFor="staff-auth-phone">
                {t.auth.phoneLabel} *
              </label>
              <input
                id="staff-auth-phone"
                type="tel"
                inputMode="numeric"
                className="pd-auth-input"
                placeholder={t.auth.phonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                required
              />
            </div>

            <div className="pd-field">
              <label className="pd-label" htmlFor="staff-auth-password">
                {t.auth.passwordLabel} *
              </label>
              <input
                id="staff-auth-password"
                type="password"
                className="pd-auth-input"
                placeholder={
                  mode === "signup"
                    ? t.auth.passwordPlaceholderSignup
                    : t.auth.passwordPlaceholderLogin
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                required
              />
            </div>

            <button
              type="submit"
              className="pd-btn pd-btn--primary pd-auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="pd-spin" aria-hidden="true" />
                  {t.auth.submitting}
                </>
              ) : mode === "signup" ? (
                <>
                  <UserPlus size={18} aria-hidden="true" />
                  {t.auth.submitSignup}
                </>
              ) : (
                <>
                  <LogIn size={18} aria-hidden="true" />
                  {t.auth.submitLogin}
                </>
              )}
            </button>

            {mode === "login" && (
              <div
                style={{
                  marginTop: "0.25rem",
                  padding: "0.75rem",
                  borderRadius: "10px",
                  backgroundColor: "#F5F8FA",
                  border: "1px solid #D5E0EA",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                <span className="pd-label">
                  Quick Demo Credentials (tap to fill):
                </span>
                <div className="pd-role-grid">
                  <button
                    type="button"
                    className="pd-role-card"
                    onClick={() => {
                      setPhone("9111111111");
                      setPassword("pharmacist123");
                      setError(null);
                    }}
                  >
                    <span className="pd-role-title">
                      <ShieldCheck size={15} color="#0D9488" aria-hidden="true" />
                      Demo Pharmacist
                    </span>
                    <span className="pd-role-desc">
                      9111111111 / pharmacist123
                    </span>
                  </button>
                  <button
                    type="button"
                    className="pd-role-card"
                    onClick={() => {
                      setPhone("9222222222");
                      setPassword("caregiver123");
                      setError(null);
                    }}
                  >
                    <span className="pd-role-title">
                      <HeartHandshake size={15} color="#12304A" aria-hidden="true" />
                      Demo Caregiver
                    </span>
                    <span className="pd-role-desc">
                      9222222222 / caregiver123
                    </span>
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default StaffAuthModal;
