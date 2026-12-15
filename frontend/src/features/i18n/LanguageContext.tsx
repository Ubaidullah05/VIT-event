import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { TRANSLATIONS, type AppTranslations } from "./translations";
import {
  APP_LANGUAGES,
  toVoiceLanguage,
  type AppLanguage,
  type LanguageOption,
} from "./types";
import type { VoiceLanguage } from "../patient-guide/types";

const STORAGE_KEY = "pictadose.prototype.language";

function readStoredLanguage(): AppLanguage {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "en" || raw === "ta" || raw === "hi") {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return "en";
}

export interface LanguageContextValue {
  language: AppLanguage;
  voiceLanguage: VoiceLanguage;
  languageLabel: string;
  languages: LanguageOption[];
  setLanguage: (lang: AppLanguage) => void;
  t: AppTranslations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguage] = useState<AppLanguage>(readStoredLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage failures.
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    const option =
      APP_LANGUAGES.find((item) => item.code === language) ?? APP_LANGUAGES[0];
    return {
      language,
      voiceLanguage: toVoiceLanguage(language),
      languageLabel: option.label,
      languages: APP_LANGUAGES,
      setLanguage,
      t: TRANSLATIONS[language],
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: "en",
      voiceLanguage: "en-IN",
      languageLabel: "English",
      languages: APP_LANGUAGES,
      setLanguage: () => {},
      t: TRANSLATIONS.en,
    };
  }
  return ctx;
}
