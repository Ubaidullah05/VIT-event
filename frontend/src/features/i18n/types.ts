import type { VoiceLanguage } from "../patient-guide/types";

export type AppLanguage = "en" | "ta" | "hi";

export interface LanguageOption {
  code: AppLanguage;
  voiceLanguage: VoiceLanguage;
  label: string;
  englishLabel: string;
}

export const APP_LANGUAGES: LanguageOption[] = [
  {
    code: "en",
    voiceLanguage: "en-IN",
    label: "English",
    englishLabel: "English",
  },
  {
    code: "ta",
    voiceLanguage: "ta-IN",
    label: "தமிழ்",
    englishLabel: "Tamil",
  },
  {
    code: "hi",
    voiceLanguage: "hi-IN",
    label: "हिन्दी",
    englishLabel: "Hindi",
  },
];

export function toVoiceLanguage(language: AppLanguage): VoiceLanguage {
  switch (language) {
    case "ta":
      return "ta-IN";
    case "hi":
      return "hi-IN";
    default:
      return "en-IN";
  }
}

export function toAppLanguage(voiceLanguage: VoiceLanguage): AppLanguage {
  switch (voiceLanguage) {
    case "ta-IN":
      return "ta";
    case "hi-IN":
      return "hi";
    default:
      return "en";
  }
}
