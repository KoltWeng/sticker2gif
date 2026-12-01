import {
  Archive,
  Crown,
  Download,
  Heart,
  Loader2,
  LogIn,
  ShieldCheck,
  Square,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AdSlot } from "./components/AdSlot";
import { AuthModal } from "./components/AuthModal";
import { InfoSections } from "./components/InfoSections";
import { PlatformAppIcon } from "./components/PlatformIcons";
import { TabbyCatMascot } from "./components/TabbyCatMascot";
import { formatBytes, packGifsAsZip, runConversion } from "./converters/orchestrator";
import { LOCALE_LABELS, useI18n, type Locale } from "./i18n";
import type { AccountState, ConvertedGif, LogEntry, QualityPreset } from "./types";

const DEFAULT_ACCOUNT: AccountState = {
  isPro: false,
  plan: "free",
  expiresAt: null,
  dailyLimit: 5,
  usedToday: 0,
  remainingToday: 5,
  hasServerTelegramToken: false,
  demoRedeemCode: null,
  user: null,
};

const LOCALES: Locale[] = ["zh", "en", "ja"];

function detectPlatformBadge(
  url: string,
  unknownLabel: string,
): { platform: "telegram" | "line" | "x" | null; label: string } | null {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes("t.me") || trimmed.includes("telegram")) {
    return { platform: "telegram", label: "Telegram" };
  }
  if (trimmed.includes("line.me") || trimmed.includes("store.line")) {
    return { platform: "line", label: "LINE" };
  }
  if (
    trimmed.includes("x.com") ||
    trimmed.includes("twitter.com") ||
    trimmed.includes("fxtwitter.com") ||
    trimmed.includes("vxtwitter.com") ||
    trimmed.includes("fixupx.com") ||
    trimmed.includes("t.co/")
  ) {
    return { platform: "x", label: "X (Twitter)" };
  }
  return { platform: null, label: unknownLabel };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function App() {
  const { locale, setLocale, t } = useI18n();

  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState<QualityPreset>("original");
  const [account, setAccount] = useState<AccountState>(DEFAULT_ACCOUNT);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [freeNoticeOpen, setFreeNoticeOpen] = useState(false);

  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [gifs, setGifs] = useState<ConvertedGif[]>([]);
  const [packMeta, setPackMeta] = useState<{ packName: string; title: string } | null>(null);
  const [previewGif, setPreviewGif] = useState<ConvertedGif | null>(null);
  const [zipping, setZipping] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const logBoxRef = useRef<HTMLDivElement | null>(null);
  const logIdRef = useRef(1);

  useEffect(() => {
    fetch("/api/account")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AccountState | null) => {
        if (data) setAccount(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [logs]);

  useEffect(() => {
    return () => {
      for (const g of gifs) URL.revokeObjectURL(g.objectUrl);
    };
  }, [gifs]);

  function appendLog(text: string, level: LogEntry["level"] = "muted") {
    setLogs((prev) => [...prev, { id: logIdRef.current++, text, level }]);
  }

  function clearGifs() {
    for (const g of gifs) URL.revokeObjectURL(g.objectUrl);
    setGifs([]);
    setPackMeta(null);
  }

  async function handleStart() {
    const trimmed = url.trim();
    if (!trimmed || converting) return;

    clearGifs();
    setLogs([]);
    setProgress({ done: 0, total: 0 });
    setConverting(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await runConversion(
        trimmed,
        {
          quality,
          signal: controller.signal,
          t,
        },
        {
          onLog: appendLog,
          onProgress: (done, total) => setProgress({ done, total }),
          onGifReady: (gif) => setGifs((prev) => [...prev, gif]),
          onAccountUpdate: (next) => setAccount(next),
          onQuotaExceeded: () => setFreeNoticeOpen(true),
        },
      );
      if (result) {
        setPackMeta({ packName: result.packName, title: result.title });
      }
    } catch (err) {
      if (controller.signal.aborted) {
        appendLog(t.logStopped, "muted");
      } else {
        appendLog(`❌ ${err instanceof Error ? err.message : String(err)}`, "error");
      }
    } finally {
      setConverting(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  async function handleDownloadZip() {
    if (!gifs.length) return;
    setZipping(true);
    try {
      const name = packMeta?.packName || "uncleweng_stickers";
      const zipBlob = await packGifsAsZip(name, gifs);
      triggerDownload(zipBlob, `${name}.zip`);
    } finally {
      setZipping(false);
    }
  }

  const platformBadge = detectPlatformBadge(url, t.platformUnknown);
  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="app-shell">
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-grid" />
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
      </div>

      <div className="page">
        <header className="topbar reveal" style={{ animationDelay: "0ms" }}>
          <div className="brand">
            <div className="brand-avatar-wrap">
              <img
                src="/avatar-weng.jpg"
                alt={t.brandName}
                className="brand-avatar"
              />
            </div>
            <div className="brand-text">
              <div className="brand-title-row">
                <h1>{t.brandName}</h1>
                <span className="ver-pill">WASM</span>
              </div>
              <p className="brand-sub">{t.brandSubtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            <span className="badge badge-stable">
              <span className="status-dot" />
              {t.badgeFreePeriod}
            </span>

            <button
              type="button"
              className="btn btn-sm btn-stable-pro btn-pro"
              onClick={() => setFreeNoticeOpen(true)}
            >
              <Crown size={13} />
              {t.btnUpgradePro}
            </button>

            <button
              type="button"
              className={`btn btn-sm btn-outline btn-stable-auth ${account.user ? "btn-user-signed" : ""}`}
              onClick={() => setAuthModalOpen(true)}
            >
              {account.user ? (
                <>
                  <span className="user-wechat-dot" aria-hidden="true" />
                  <span className="user-btn-name">{account.user.name}</span>
                </>
              ) : (
                <>
                  <LogIn size={13} />
                  {t.btnSignIn}
                </>
              )}
            </button>

            <div className="lang-switch" role="group" aria-label="Language">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  className={`lang-btn ${locale === loc ? "active" : ""}`}
                  onClick={() => setLocale(loc)}
                  aria-pressed={locale === loc}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main>
          <section className="card card-hero reveal" style={{ animationDelay: "60ms" }}>
            <div className="hero-top">
              <div className="hero-platforms" aria-hidden="true">
                <PlatformAppIcon platform="x" size={30} />
                <PlatformAppIcon platform="telegram" size={30} />
                <PlatformAppIcon platform="line" size={30} />
              </div>
              <h2 className="hero-heading">{t.heroTitle}</h2>
            </div>

            <div className="section-label section-label-hero">
              <span className="label-with-dot">
                <span className={`pulse-dot ${converting ? "active" : ""}`} />
                {t.inputLabel}
              </span>
              {platformBadge && (
                <span className="platform-pill">
                  {platformBadge.platform && (
                    <PlatformAppIcon platform={platformBadge.platform} size={16} />
                  )}
                  {platformBadge.label}
                </span>
              )}
            </div>

            <div className="input-row input-row-hero">
              <div className="input-wrap">
                <input
                  type="url"
                  className="url-input url-input-hero mono-input"
                  placeholder={t.inputPlaceholder}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleStart();
                  }}
                  disabled={converting}
                />
              </div>
              {converting ? (
                <button type="button" className="btn btn-danger-outline btn-convert" onClick={handleStop}>
                  <Square size={15} />
                  {t.btnStop}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-glow btn-convert"
                  onClick={() => void handleStart()}
                  disabled={!url.trim()}
                >
                  <Zap size={17} />
                  {t.btnStart}
                </button>
              )}
            </div>

            <div className="hint-bar">
              <span className="mono-hint">{t.inputExample}</span>
            </div>

            <div className="controls-row">
              <div className="preset-group" role="group" aria-label="Quality preset">
                <button
                  type="button"
                  className={`preset-btn ${quality === "original" ? "active" : ""}`}
                  onClick={() => setQuality("original")}
                  disabled={converting}
                >
                  {t.presetOriginal}
                </button>
                <button
                  type="button"
                  className={`preset-btn ${quality === "wechat" ? "active" : ""}`}
                  onClick={() => setQuality("wechat")}
                  disabled={converting}
                >
                  {t.presetChat}
                </button>
              </div>

              <span className="local-badge">
                <ShieldCheck size={14} className="accent-icon" />
                {t.localOnlyBadge}
              </span>
            </div>
          </section>

          {(converting || logs.length > 0) && (
            <section className="card terminal-card reveal">
              <div className="terminal-bar">
                <div className="terminal-dots" aria-hidden="true">
                  <span className="dot-red" />
                  <span className="dot-yellow" />
                  <span className="dot-green" />
                </div>
                <span className="terminal-title">
                  {converting ? <Loader2 size={13} className="spin" /> : <Terminal size={13} />}
                  {t.logTitle}
                </span>
                <span className="terminal-progress-text">
                  {progress.total > 0 ? `${progress.done}/${progress.total} · ${percent}%` : "READY"}
                </span>
              </div>

              {progress.total > 0 && (
                <div className="progress-track">
                  <div
                    className={`progress-fill ${converting ? "shimmer" : ""}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              )}

              <div className="log-box" ref={logBoxRef}>
                {logs.map((entry) => (
                  <div key={entry.id} className={`log-line log-${entry.level}`}>
                    {entry.text}
                  </div>
                ))}
              </div>
            </section>
          )}

          <AdSlot
            isPro={false}
            onUpgradeClick={() => setFreeNoticeOpen(true)}
          />

          {gifs.length > 0 && (
            <section className="card reveal">
              <div className="gallery-header">
                <div>
                  <h2 className="gallery-title">
                    {t.galleryCount(gifs.length, packMeta?.title)}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => void handleDownloadZip()}
                  disabled={zipping}
                >
                  <Archive size={14} />
                  {zipping ? t.btnZipping : t.btnDownloadZipPro}
                </button>
              </div>

              <div className="gif-grid">
                {gifs.map((gif, idx) => (
                  <div
                    key={gif.id}
                    className="gif-card"
                    style={{ animationDelay: `${Math.min(idx * 35, 350)}ms` }}
                  >
                    <div className="gif-thumb" onClick={() => setPreviewGif(gif)}>
                      <img src={gif.objectUrl} alt={gif.fileName} loading="lazy" />
                    </div>
                    <div className="gif-meta">
                      <div>
                        <div className="gif-name">{gif.fileName}</div>
                        <div className="gif-size">
                          {formatBytes(gif.sizeBytes)} · {gif.sourceTag}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        title={t.downloadSingleTitle(gif.fileName)}
                        onClick={() => triggerDownload(gif.blob, gif.fileName)}
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="reveal" style={{ animationDelay: "120ms" }}>
            <InfoSections />
          </div>
        </main>

        <footer className="footer">
          <div>{t.footerText}</div>
          <nav className="footer-links" aria-label="Legal and studio links">
            <a href="https://koltgames.com/" target="_blank" rel="noopener noreferrer">{t.footerLinkHome}</a>
            <span aria-hidden="true">·</span>
            <a href="https://koltgames.com/guides/sticker-to-gif-guide.html" target="_blank" rel="noopener noreferrer">{t.footerLinkGuide}</a>
            <span aria-hidden="true">·</span>
            <a href="https://koltgames.com/privacy.html" target="_blank" rel="noopener noreferrer">{t.footerLinkPrivacy}</a>
            <span aria-hidden="true">·</span>
            <a href="https://koltgames.com/terms.html" target="_blank" rel="noopener noreferrer">{t.footerLinkTerms}</a>
            <span aria-hidden="true">·</span>
            <a href="https://koltgames.com/contact.html" target="_blank" rel="noopener noreferrer">{t.footerLinkContact}</a>
          </nav>
        </footer>
      </div>

      <TabbyCatMascot />

      <AuthModal
        open={authModalOpen}
        account={account}
        onClose={() => setAuthModalOpen(false)}
        onAccountChange={(next) => setAccount(next)}
        onOpenPro={() => setFreeNoticeOpen(true)}
      />

      {freeNoticeOpen && (
        <div className="modal-backdrop" onClick={() => setFreeNoticeOpen(false)}>
          <div className="modal modal-notice" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Heart size={18} color="#f59e0b" fill="#f59e0b" />
                {t.freeNoticeTitle}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setFreeNoticeOpen(false)}
                aria-label={t.proModalClose}
              >
                <X size={16} />
              </button>
            </div>
            <p className="notice-message">{t.freeNoticeMessage}</p>
            <p className="notice-sub">{t.freeNoticeSub}</p>
            <button
              type="button"
              className="btn btn-primary btn-glow"
              style={{ width: "100%" }}
              onClick={() => setFreeNoticeOpen(false)}
            >
              {t.freeNoticeOk}
            </button>
          </div>
        </div>
      )}

      {previewGif && (
        <div className="modal-backdrop" onClick={() => setPreviewGif(null)}>
          <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="mono-title">
                {previewGif.fileName} · {formatBytes(previewGif.sizeBytes)}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPreviewGif(null)}
                aria-label={t.previewCloseLabel}
              >
                <X size={16} />
              </button>
            </div>
            <div className="preview-stage">
              <img src={previewGif.objectUrl} alt={previewGif.fileName} />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-glow"
              style={{ width: "100%" }}
              onClick={() => triggerDownload(previewGif.blob, previewGif.fileName)}
            >
              <Download size={15} />
              {t.btnSaveSingleGif}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
