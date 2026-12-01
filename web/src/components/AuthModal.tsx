import { Crown, KeyRound, Loader2, LogOut, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n";
import type { AccountState } from "../types";

interface AuthModalProps {
  open: boolean;
  account: AccountState;
  onClose: () => void;
  onAccountChange: (next: AccountState) => void;
  onOpenPro: () => void;
}

function WeChatGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M9.5 4C5.36 4 2 6.82 2 10.3c0 1.98 1.09 3.74 2.8 4.9l-.7 2.13 2.47-1.24c.9.27 1.88.41 2.93.41.32 0 .64-.02.95-.05-.2-.58-.31-1.2-.31-1.85 0-3.2 2.9-5.8 6.48-5.8.23 0 .46.01.68.03C16.57 5.95 13.36 4 9.5 4zm-2.55 4.9a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9zm5.1 0a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9z"
        fill="currentColor"
      />
      <path
        d="M16.62 9.8c-3.09 0-5.6 2.17-5.6 4.85s2.51 4.85 5.6 4.85c.78 0 1.52-.14 2.19-.38l1.98 1-.56-1.74c1.21-.9 1.99-2.23 1.99-3.73 0-2.68-2.51-4.85-5.6-4.85zm-1.88 4a.78.78 0 1 1 0-1.56.78.78 0 0 1 0 1.56zm3.76 0a.78.78 0 1 1 0-1.56.78.78 0 0 1 0 1.56z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  account,
  onClose,
  onAccountChange,
  onOpenPro,
}: AuthModalProps) {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const user = account.user ?? null;
  const wechatReady = account.authProviders?.wechat ?? true;
  const wechatMpName = account.authProviders?.wechatMpName ?? null;
  const wechatQrUrl = account.authProviders?.wechatQrUrl ?? null;

  async function handleWeChatVerify(e: FormEvent) {
    e.preventDefault();
    const cleaned = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setError(t.wechatInvalidCode);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch("/api/auth/wechat/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string; account?: AccountState };
      if (!resp.ok || !data.account) {
        setError(data.error || t.wechatInvalidCode);
        return;
      }
      onAccountChange(data.account);
      setCode("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.networkError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch("/api/logout", { method: "POST" });
      const data = (await resp.json()) as { account?: AccountState };
      if (data.account) {
        onAccountChange(data.account);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.networkError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-auth" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="wechat-title-badge">
                <WeChatGlyph size={16} />
              </span>
              {user ? t.authProfileTitle : t.wechatLoginTitle}
            </h3>
            {!user && <p className="modal-subtitle">{t.wechatLoginSubtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.proModalClose}>
            <X size={16} />
          </button>
        </div>

        {user ? (
          <div className="profile-card">
            <div className="profile-row">
              <div className="avatar-circle avatar-lg avatar-wechat">
                <WeChatGlyph size={22} />
              </div>
              <div className="profile-meta">
                <div className="profile-name">{user.name}</div>
                <span className="provider-chip provider-chip-wechat">{t.wechatVerifiedChip}</span>
              </div>
            </div>

            <div className="profile-plan-row">
              <span className="profile-plan-label">{t.authPlanLabel}</span>
              <span className={`badge ${account.isPro ? "badge-pro" : ""}`}>
                {account.isPro ? t.badgePro : t.badgeFreePeriod}
              </span>
            </div>

            <p className="adv-note">{t.wechatSyncDesc}</p>

            {error && <p className="error-text">{error}</p>}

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
                disabled={submitting}
                onClick={() => void handleLogout()}
              >
                <LogOut size={15} />
                {t.btnSignOut}
              </button>
            </div>
          </div>
        ) : (
          <div className="wechat-login-body">
            {wechatQrUrl && (
              <div className="wechat-qr-box">
                <img src={wechatQrUrl} alt={wechatMpName || "WeChat Official Account QR"} />
                {wechatMpName && <span className="wechat-mp-name">{wechatMpName}</span>}
              </div>
            )}

            <ol className="wechat-steps">
              <li>
                <span className="step-num">1</span>
                <span>{t.wechatStep1(wechatMpName)}</span>
              </li>
              <li>
                <span className="step-num">2</span>
                <span>{t.wechatStep2}</span>
              </li>
              <li>
                <span className="step-num">3</span>
                <span>{t.wechatStep3}</span>
              </li>
            </ol>

            {!wechatReady && <p className="error-text">{t.wechatNotConfigured}</p>}

            <form className="auth-form" onSubmit={(e) => void handleWeChatVerify(e)}>
              <label htmlFor="wechat-otp-input" className="field-label">
                {t.wechatCodeLabel}
              </label>
              <input
                id="wechat-otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="url-input mono-input wechat-code-input"
                placeholder={t.wechatCodePlaceholder}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/[^\d]/g, "").slice(0, 6));
                  if (error) setError(null);
                }}
                disabled={submitting || !wechatReady}
              />

              {error && <p className="error-text">{error}</p>}

              <button
                type="submit"
                className="btn btn-wechat"
                style={{ width: "100%", marginTop: 4 }}
                disabled={submitting || !wechatReady || code.length !== 6}
              >
                {submitting ? <Loader2 size={15} className="spin" /> : <KeyRound size={15} />}
                {submitting ? t.wechatSubmittingBtn : t.wechatSubmitBtn}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
