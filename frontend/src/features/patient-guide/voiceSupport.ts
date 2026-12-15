import type {
  ExplicitFoodRelation,
  MedicationRecord,
  PrescriptionRecord,
  TimeOfDay,
  VoiceLanguage,
} from "./types";
import { isExplicitFoodRelation } from "./visualPlanIdentity";

export type VoicePlaybackStatus = "idle" | "playing" | "paused" | "error";

export interface VoiceAvailability {
  language: VoiceLanguage;
  speechApiSupported: boolean;
  available: boolean;
  exactVoiceFound: boolean;
  fallbackVoiceUsed: boolean;
  voiceName: string | null;
  message: string | null;
}

export interface VoiceTtsProvider {
  readonly providerName: string;
  isSupported(): boolean;
  getAvailability(language: VoiceLanguage): VoiceAvailability;
  subscribeVoicesChanged(listener: () => void): () => void;
  speak(
    text: string,
    language: VoiceLanguage,
    callbacks: {
      onStart?: () => void;
      onEnd?: () => void;
      onPause?: () => void;
      onResume?: () => void;
      onError?: (message: string) => void;
    }
  ): void;
  pause(): void;
  resume(): boolean;
  stop(): void;
}

const TIME_LABELS_EN: Record<TimeOfDay, string> = {
  morning: "morning",
  midday: "midday",
  evening: "evening",
  bedtime: "bedtime",
};

const TIME_LABELS_TA: Record<TimeOfDay, string> = {
  morning: "காலை",
  midday: "மதியம்",
  evening: "மாலை",
  bedtime: "இரவு உறங்கும் முன்",
};

const FOOD_LABELS_EN: Record<ExplicitFoodRelation, string> = {
  before: "before food",
  with: "with food",
  after: "after food",
};

const FOOD_LABELS_TA: Record<ExplicitFoodRelation, string> = {
  before: "உணவுக்கு முன்",
  with: "உணவுடன்",
  after: "உணவுக்குப் பின்",
};

/**
 * Generates strictly factual spoken text from pharmacist-approved fields only.
 * Never adds advice, interpretation, or unprescribed instructions.
 */
export function buildApprovedMedicationSpeechText(
  med: MedicationRecord,
  language: VoiceLanguage
): string {
  const nameAndStrength = [med.medicine_name.trim(), med.strength?.trim()]
    .filter(Boolean)
    .join(" ");

  const units = med.dose_units ?? 0;
  const unit = med.dose_unit;

  if (language === "ta-IN") {
    const unitTa =
      unit === "capsule"
        ? "கேப்சூல்"
        : units === 1
          ? "மாத்திரை"
          : "மாத்திரைகள்";
    const scheduleParts = med.schedule
      .filter((s) => s.time_of_day !== null)
      .map((s) => {
        const timeText = s.time_of_day ? TIME_LABELS_TA[s.time_of_day] : "";
        const exactText = s.exact_time ? ` (${s.exact_time})` : "";
        const foodText = isExplicitFoodRelation(s.food_relation)
          ? `, ${FOOD_LABELS_TA[s.food_relation]}`
          : "";
        return `${timeText}${exactText}${foodText}`;
      });
    const scheduleJoined = scheduleParts.join(", மற்றும் ");
    return `${nameAndStrength}: ${units} ${unitTa}${scheduleJoined ? `, ${scheduleJoined}` : ""}.`;
  }

  const unitEn = unit
    ? `${unit}${units === 1 ? "" : "s"}`
    : "unit";
  const scheduleParts = med.schedule
    .filter((s) => s.time_of_day !== null)
    .map((s) => {
      const timeText = s.time_of_day ? TIME_LABELS_EN[s.time_of_day] : "";
      const exactText = s.exact_time ? ` at ${s.exact_time}` : "";
      const foodText = isExplicitFoodRelation(s.food_relation)
        ? ` ${FOOD_LABELS_EN[s.food_relation]}`
        : "";
      return `${timeText}${exactText}${foodText}`;
    });
  const scheduleJoined = scheduleParts.join(" and ");
  return `${nameAndStrength}: ${units} ${unitEn}${scheduleJoined ? `, ${scheduleJoined}` : ""}.`;
}

export function buildApprovedPlanSpeechText(
  prescription: PrescriptionRecord,
  language: VoiceLanguage,
  targetMedicineId?: string
): string {
  const meds = targetMedicineId
    ? prescription.medicines.filter((m) => m.medicine_id === targetMedicineId)
    : prescription.medicines;

  return meds
    .filter((m) => m.dose_units !== null && m.dose_unit !== null)
    .map((m) => buildApprovedMedicationSpeechText(m, language))
    .join(" ");
}

function findMatchingVoice(
  voices: SpeechSynthesisVoice[],
  language: VoiceLanguage
): {
  voice: SpeechSynthesisVoice | null;
  exact: boolean;
  fallback: boolean;
} {
  const targetLower = language.toLowerCase();
  const baseLang = targetLower.split("-")[0];

  const exactMatch = voices.find(
    (v) => v.lang.toLowerCase().replace("_", "-") === targetLower
  );
  if (exactMatch) {
    return { voice: exactMatch, exact: true, fallback: false };
  }

  const familyMatch = voices.find((v) =>
    v.lang.toLowerCase().replace("_", "-").startsWith(`${baseLang}-`) ||
    v.lang.toLowerCase() === baseLang
  );
  if (familyMatch) {
    return {
      voice: familyMatch,
      exact: false,
      fallback: language === "en-IN",
    };
  }

  return { voice: null, exact: false, fallback: false };
}

export class BrowserSpeechSynthesisProvider implements VoiceTtsProvider {
  readonly providerName = "browser-speech-synthesis";

  isSupported(): boolean {
    return (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined"
    );
  }

  getAvailability(language: VoiceLanguage): VoiceAvailability {
    if (!this.isSupported()) {
      return {
        language,
        speechApiSupported: false,
        available: false,
        exactVoiceFound: false,
        fallbackVoiceUsed: false,
        voiceName: null,
        message:
          "Audio playback is not supported in this browser. The visual plan remains usable without sound.",
      };
    }

    const voices = window.speechSynthesis.getVoices();
    const match = findMatchingVoice(voices, language);

    if (!match.voice) {
      if (language === "ta-IN") {
        return {
          language,
          speechApiSupported: true,
          available: false,
          exactVoiceFound: false,
          fallbackVoiceUsed: false,
          voiceName: null,
          message:
            "Tamil (ta-IN) voice is unavailable on this device/browser. The visual plan remains usable without audio.",
        };
      }
      return {
        language,
        speechApiSupported: true,
        available: false,
        exactVoiceFound: false,
        fallbackVoiceUsed: false,
        voiceName: null,
        message:
          "English (en-IN) voice is unavailable on this device/browser. The visual plan remains usable without audio.",
      };
    }

    return {
      language,
      speechApiSupported: true,
      available: true,
      exactVoiceFound: match.exact,
      fallbackVoiceUsed: match.fallback,
      voiceName: match.voice.name,
      message: match.fallback
        ? `Using available English voice (${match.voice.lang}) because en-IN is not installed on this device.`
        : null,
    };
  }

  subscribeVoicesChanged(listener: () => void): () => void {
    if (!this.isSupported()) {
      return () => {};
    }
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", listener);
      return () => synth.removeEventListener("voiceschanged", listener);
    }
    return () => {};
  }

  speak(
    text: string,
    language: VoiceLanguage,
    callbacks: {
      onStart?: () => void;
      onEnd?: () => void;
      onPause?: () => void;
      onResume?: () => void;
      onError?: (message: string) => void;
    }
  ): void {
    if (!this.isSupported()) {
      callbacks.onError?.("Browser Speech Synthesis is not supported.");
      return;
    }

    const availability = this.getAvailability(language);
    if (!availability.available) {
      callbacks.onError?.(
        availability.message || `Selected voice (${language}) is unavailable.`
      );
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 0.92;

    const voices = window.speechSynthesis.getVoices();
    const match = findMatchingVoice(voices, language);
    if (match.voice) {
      utterance.voice = match.voice;
    }

    utterance.onstart = () => callbacks.onStart?.();
    utterance.onend = () => callbacks.onEnd?.();
    utterance.onpause = () => callbacks.onPause?.();
    utterance.onresume = () => callbacks.onResume?.();
    utterance.onerror = (event) => {
      if (event.error === "interrupted" || event.error === "canceled") {
        callbacks.onEnd?.();
        return;
      }
      callbacks.onError?.(
        `Voice playback error (${event.error || "unavailable"}). Visual plan remains usable without audio.`
      );
    };

    window.speechSynthesis.speak(utterance);
  }

  pause(): void {
    if (this.isSupported() && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  }

  resume(): boolean {
    if (this.isSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      return true;
    }
    return false;
  }

  stop(): void {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  }
}

export function createVoiceTtsProvider(): VoiceTtsProvider {
  return new BrowserSpeechSynthesisProvider();
}
