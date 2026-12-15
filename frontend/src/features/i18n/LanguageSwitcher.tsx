import React, { useEffect, useState } from "react";
import { Check, ChevronDown, Globe, Info, X } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import "./LanguageSwitcher.css";

/**
 * Navbar language button + modal sheet (modeled on LanguageSheet in pictadose.zip).
 * Lets the user convert prototype texts and spoken voice to English, Tamil, or Hindi.
 */
export const NavbarLanguageControl: React.FC = () => {
  const { language, languageLabel, languages, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="app-nav-btn app-nav-lang-btn"
        onClick={() => setOpen(true)}
        aria-label={`${t.common.changeLanguage}: ${languageLabel}`}
        title={t.common.changeLanguage}
      >
        <Globe size={15} aria-hidden="true" />
        <span>{languageLabel}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>

      {open && (
        <div
          className="pd-lang-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pd-lang-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="pd-lang-modal">
            <div className="pd-lang-header">
              <div>
                <h2 id="pd-lang-modal-title" className="pd-lang-title">
                  {t.common.chooseLanguage}
                </h2>
                <p className="pd-lang-desc">{t.common.languageHint}</p>
              </div>
              <button
                type="button"
                className="pd-lang-close"
                onClick={() => setOpen(false)}
                aria-label={t.common.close}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="pd-lang-list">
              {languages.map((option) => {
                const selected = option.code === language;
                return (
                  <button
                    key={option.code}
                    type="button"
                    aria-pressed={selected}
                    className={`pd-lang-option ${
                      selected ? "pd-lang-option--active" : ""
                    }`}
                    onClick={() => {
                      setLanguage(option.code);
                      setOpen(false);
                    }}
                  >
                    <span>
                      <span className="pd-lang-native">{option.label}</span>
                      <span className="pd-lang-eng">{option.englishLabel}</span>
                    </span>
                    {selected && (
                      <span className="pd-lang-check" aria-hidden="true">
                        <Check size={18} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <p className="pd-lang-note">
              <Info size={15} aria-hidden="true" className="pd-lang-note-icon" />
              <span>{t.common.languageModalNote}</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Large-target inline language selector card for the patient starting screen.
 */
export const InlineLanguageSelector: React.FC = () => {
  const { language, languages, setLanguage, t } = useLanguage();

  return (
    <section
      className="pd-inline-lang-card"
      aria-labelledby="inline-lang-heading"
    >
      <div className="pd-inline-lang-head">
        <span className="pd-inline-lang-icon" aria-hidden="true">
          <Globe size={20} />
        </span>
        <div>
          <h3 id="inline-lang-heading" className="pd-inline-lang-title">
            {t.patientHome.languageCardTitle}
          </h3>
          <p className="pd-inline-lang-hint">{t.patientHome.languageCardHint}</p>
        </div>
      </div>

      <div className="pd-inline-lang-grid" role="group" aria-label={t.common.chooseLanguage}>
        {languages.map((option) => {
          const selected = option.code === language;
          return (
            <button
              key={option.code}
              type="button"
              aria-pressed={selected}
              className={`pd-inline-lang-tile ${
                selected ? "pd-inline-lang-tile--active" : ""
              }`}
              onClick={() => setLanguage(option.code)}
            >
              <span className="pd-inline-lang-native">{option.label}</span>
              <span className="pd-inline-lang-eng">{option.englishLabel}</span>
              {selected && (
                <span className="pd-inline-lang-badge">
                  <Check size={12} aria-hidden="true" />
                  {t.common.selected}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
