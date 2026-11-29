import { Crown, KeyRound, LogOut, Mail, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n";
import type { AccountState, DemoUser } from "../types";

interface AuthModalProps {
  open: boolean;
  user: DemoUser | null;
  account: AccountState;
  onClose: () => void;
  onLogin: (user: DemoUser) => void;
  onLogout: () => void;
  onOpenPro: () => void;
}

function makeInitials(nameOrEmail: string): string {
  const clean = nameOrEmail.trim();
  if (!clean) return "UW";
  const parts = clean.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function AuthModal({
  open,
  user,
  account,
  onClose,
  onLogin,
  onLogout,
  onOpenPro,
}: AuthModalProps) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSendCode() {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError(t.authInvalidEmail);
      return;
    }
    setError(null);
    setCodeSent(true);
    if (!otp) setOtp("888888");
  }

  function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError(t.authInvalidEmail);
      return;
    }
    setError(null);
    const localName = trimmed.split("@")[0];
    onLogin({
      name: localName,
      email: trimmed,
      provider: "email",
      initials: makeInitials(localName),
    });
    setCodeSent(false);
    setOtp("");
    onClose();
  }

  function handleOAuthDemo(provider: "google" | "github") {
    const demo: DemoUser =
      provider === "google"
        ? {
            name: "Weng Studio",
            email: "studio@gmail.com",
            provider: "google",
            initials: "WS",
          }
        : {
            name: "weng-dev",
            email: "dev@users.noreply.github.com",
            provider: "github",
            initials: "WD",
          };
    onLogin(demo);
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-auth" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={19} className="accent-icon" />
              {user ? t.authProfileTitle : t.authModalTitle}
            </h3>
            {!user && <p className="modal-subtitle">{t.authModalSubtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.proModalClose}>
            <X size={16} />
          </button>
        </div>

        {user ? (
          <div className="profile-card">
            <div className="profile-row">
              <div className="avatar-circle avatar-lg">{user.initials}</div>
              <div className="profile-meta">
                <div className="profile-name">{user.name}</div>
                <div className="profile-email">{user.email}</div>
                <span className="provider-chip">{user.provider.toUpperCase()} · MVP DEMO</span>
              </div>
            </div>

            <div className="profile-plan-row">
              <span className="profile-plan-label">{t.authPlanLabel}</span>
              <span className={`badge ${account.isPro ? "badge-pro" : ""}`}>
                {account.isPro
                  ? t.badgePro
                  : t.badgeFree(account.remainingToday ?? 0, account.dailyLimit)}
              </span>
            </div>

            <p className="adv-note">{t.authSyncNote}</p>

            <div className="profile-actions">
              <button
                type="button"
                className={`btn ${account.isPro ? "btn-outline" : "btn-pro"}`}
                style={{ flex: 1 }}
                onClick={() => {
                  onClose();
                  onOpenPro();
                }}
              >
                <Crown size={15} />
                {account.isPro ? t.btnManagePro : t.btnUpgradePro}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
              >
                <LogOut size={15} />
                {t.btnSignOut}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="demo-banner">
              <Sparkles size={14} className="accent-icon" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{t.authDemoNotice}</span>
            </div>

            <div className="oauth-stack">
              <button
                type="button"
                className="btn btn-oauth"
                onClick={() => handleOAuthDemo("google")}
              >
                <span className="oauth-glyph" aria-hidden="true">G</span>
                {t.authContinueGoogle}
              </button>
              <button
                type="button"
                className="btn btn-oauth"
                onClick={() => handleOAuthDemo("github")}
              >
                <span className="oauth-glyph" aria-hidden="true">⌘</span>
                {t.authContinueGithub}
              </button>
            </div>

            <div className="divider-line">
              <span>{t.authOrDivider}</span>
            </div>

            <form className="auth-form" onSubmit={handleEmailSubmit}>
              <label htmlFor="auth-email-input" className="field-label">
                {t.authEmailLabel}
              </label>
              <div className="otp-row">
                <input
                  id="auth-email-input"
                  type="email"
                  className="url-input"
                  style={{ height: 42 }}
                  placeholder={t.authEmailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleSendCode}
                >
                  {codeSent ? t.authCodeSent : t.authSendCode}
                </button>
              </div>

              <label htmlFor="auth-otp-input" className="field-label">
                {t.authCodeLabel}
              </label>
              <input
                id="auth-otp-input"
                type="text"
                inputMode="numeric"
                className="url-input mono-input"
                style={{ height: 42 }}
                placeholder={t.authCodePlaceholder}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />

              {error && <p className="error-text">{error}</p>}

              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 4 }}>
                {codeSent ? <KeyRound size={15} /> : <Mail size={15} />}
                {t.authSubmitEmail}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
