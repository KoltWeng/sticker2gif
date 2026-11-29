import { useState } from "react";
import { useI18n } from "../i18n";
import { PlatformAppIcon } from "./PlatformIcons";

export function InfoSections() {
  const { t } = useI18n();
  const [tab, setTab] = useState<"guide" | "faq" | "privacy">("guide");

  return (
    <section className="card card-info">
      <div className="info-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "guide"}
          className={`tab-btn ${tab === "guide" ? "active" : ""}`}
          onClick={() => setTab("guide")}
        >
          {t.tabGuide}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "faq"}
          className={`tab-btn ${tab === "faq" ? "active" : ""}`}
          onClick={() => setTab("faq")}
        >
          {t.tabFaq}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "privacy"}
          className={`tab-btn ${tab === "privacy" ? "active" : ""}`}
          onClick={() => setTab("privacy")}
        >
          {t.tabPrivacy}
        </button>
      </div>

      {tab === "guide" && (
        <div className="info-grid">
          {t.guideItems.map((item) => (
            <div key={item.title} className="info-item">
              <div className="guide-head">
                <PlatformAppIcon platform={item.platform} size={34} />
                <h4>{item.title}</h4>
              </div>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "faq" && (
        <div className="faq-list">
          {t.faqItems.map((item) => (
            <div key={item.q} className="faq-item">
              <strong>{item.q}</strong>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "privacy" && (
        <div className="faq-list">
          {t.privacyItems.map((item) => (
            <div key={item.title} className="faq-item">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
