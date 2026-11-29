import { Crown, ExternalLink, KeyRound, Lock, LogIn, LogOut, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n";
import type { AccountState, DemoUser } from "../types";

interface ProModalProps {
  open: boolean;
  user: DemoUser | null;
  account: AccountState;
  onClose: () => void;
  onAccountChange: (next: AccountState) => void;
  onRequestLogin: () => void;
}

export function ProModal({
  open,
  user,
  account,
  onClose,
  onAccountChange,
  onRequestLogin,
}: ProModalProps) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const checkoutUrl = (import.meta.env.VITE_PAY_CHECKOUT_URL as string | undefined)?.trim();

  if (!open) return null;

  async function handleRedeem(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequestLogin();
      return;
    }
    if (!code.trim()) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const resp = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), email: user.email }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string; account?: AccountState };
      if (!resp.ok || !data.account) {
        setError(data.error || t.redeemFailedFallback);
        return;
      }
      onAccountChange(data.account);
      setSuccess(t.redeemSuccess);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.networkError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogoutPro() {
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch("/api/logout", { method: "POST" });
      const data = (await resp.json()) as { account?: AccountState };
      if (data.account) {
        onAccountChange(data.account);
        setSuccess(null);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Crown size={20} color="#d97706" />
            {account.isPro ? t.proModalTitleActive : t.proModalTitleUpgrade}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.proModalClose}>
            <X size={16} />
          </button>
        </div>

        <div className="plan-compare">
          <div className="plan-box">
            <h4>{t.planFreeTitle}</h4>
            <ul>
              {t.planFreeBullets(account.dailyLimit).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="plan-box highlight">
            <h4>{t.planProTitle}</h4>
            <ul>
              {t.planProBullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {account.isPro ? (
          <div>
            {user && (
              <p className="adv-note" style={{ marginBottom: 6 }}>
                {t.redeemBindAccount(user.email)}
              </p>
            )}
            <p className="adv-note" style={{ marginBottom: 12 }}>
              {t.proExpiresAt}
              <strong>
                {account.expiresAt
                  ? new Date(account.expiresAt).toLocaleDateString(t.htmlLang)
                  : t.proExpiresForever}
              </strong>
            </p>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: "100%" }}
              onClick={handleLogoutPro}
              disabled={submitting}
            >
              <LogOut size={15} />
              {t.btnLogoutPro}
            </button>
          </div>
        ) : (
          <div>
            {checkoutUrl ? (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-pro"
                style={{ width: "100%", marginBottom: 14 }}
              >
                <ExternalLink size={15} />
                {t.btnBuyPro}
              </a>
            ) : (
              <div className="checkout-note">
                <strong>{t.checkoutPlaceholderTitle}</strong>
                {t.checkoutPlaceholderDesc}
              </div>
            )}

            {!user ? (
              <div className="login-gate-box">
                <div className="login-gate-head">
                  <Lock size={15} />
                  <strong>{t.redeemLoginRequiredTitle}</strong>
                </div>
                <p className="login-gate-desc">{t.redeemLoginRequiredDesc}</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  onClick={onRequestLogin}
                >
                  <LogIn size={15} />
                  {t.btnSignInToRedeem}
                </button>
              </div>
            ) : (
              <div>
                <p className="bind-account-pill">{t.redeemBindAccount(user.email)}</p>
                <label htmlFor="redeem-code-input" className="field-label">
                  {t.redeemLabel}
                </label>
                <form className="redeem-form" onSubmit={handleRedeem}>
                  <input
                    id="redeem-code-input"
                    className="url-input mono-input"
                    style={{ height: 42 }}
                    placeholder={t.redeemPlaceholder}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    disabled={submitting}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting || !code.trim()}
                  >
                    <KeyRound size={15} />
                    {t.btnRedeem}
                  </button>
                </form>

                {account.demoRedeemCode && (
                  <p className="adv-note" style={{ marginTop: 8 }}>
                    {t.demoCodePrefix}
                    <code>{account.demoRedeemCode}</code> (
                    <button
                      type="button"
                      onClick={() => setCode(account.demoRedeemCode || "")}
                      className="link-btn"
                    >
                      {t.demoCodeFill}
                    </button>
                    )
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {error && (
          <p style={{ color: "var(--danger)", fontSize: 12.5, margin: "10px 0 0" }}>{error}</p>
        )}
        {success && (
          <p style={{ color: "var(--success)", fontSize: 12.5, margin: "10px 0 0" }}>{success}</p>
        )}
      </div>
    </div>
  );
}
