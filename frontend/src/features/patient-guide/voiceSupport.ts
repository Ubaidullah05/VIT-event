import type {
  ExplicitFoodRelation,
  MedicationRecord,
  PrescriptionRecord,
  TimeOfDay,
  VoiceLanguage,
} from "./types";
import { isExplicitFoodRelation } from "./visualPlanIdentity";

export type VoicePlaybackStatus = "idle" | "playing" | "paused" | "error";
export type VoiceAudioSource = "backend" | "browser" | null;

export interface VoiceAvailability {
  language: VoiceLanguage;
  speechApiSupported: boolean;
  available: boolean;
  exactVoiceFound: boolean;
  fallbackVoiceUsed: boolean;
  voiceName: string | null;
  message: string | null;
}

export interface VoiceSpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (message: string) => void;
  onSource?: (source: Exclude<VoiceAudioSource, null>) => void;
}

export interface VoiceTtsProvider {
  readonly providerName: string;
  isSupported(): boolean;
  getAvailability(language: VoiceLanguage): VoiceAvailability;
  subscribeVoicesChanged(listener: () => void): () => void;
  speak(
    text: string,
    language: VoiceLanguage,
    callbacks: VoiceSpeakCallbacks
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

const TIME_LABELS_HI: Record<TimeOfDay, string> = {
  morning: "सुबह",
  midday: "दोपहर",
  evening: "शाम",
  bedtime: "रात सोने से पहले",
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

const FOOD_LABELS_HI: Record<ExplicitFoodRelation, string> = {
  before: "खाने से पहले",
  with: "खाने के साथ",
  after: "खाने के बाद",
};

export function cleanSpokenText(text: string): string {
  return text
    .replace(/\s*\(synthetic demo\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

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

  if (language === "hi-IN") {
    const unitHi =
      unit === "capsule"
        ? "कैप्सूल"
        : units === 1
          ? "गोली"
          : "गोलियाँ";
    const scheduleParts = med.schedule
      .filter((s) => s.time_of_day !== null)
      .map((s) => {
        const timeText = s.time_of_day ? TIME_LABELS_HI[s.time_of_day] : "";
        const exactText = s.exact_time ? ` (${s.exact_time})` : "";
        const foodText = isExplicitFoodRelation(s.food_relation)
          ? `, ${FOOD_LABELS_HI[s.food_relation]}`
          : "";
        return `${timeText}${exactText}${foodText}`;
      });
    const scheduleJoined = scheduleParts.join(", और ");
    return `${nameAndStrength}: ${units} ${unitHi}${scheduleJoined ? `, ${scheduleJoined}` : ""}.`;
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

  const familyMatch = voices.find(
    (v) =>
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

function unavailableVoiceMessage(language: VoiceLanguage): string {
  if (language === "ta-IN") {
    return "Tamil (ta-IN) voice is unavailable on this device/browser. The visual plan remains usable without audio.";
  }
  if (language === "hi-IN") {
    return "Hindi (hi-IN) voice is unavailable on this device/browser. The visual plan remains usable without audio.";
  }
  return "English (en-IN) voice is unavailable on this device/browser. The visual plan remains usable without audio.";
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
      return {
        language,
        speechApiSupported: true,
        available: false,
        exactVoiceFound: false,
        fallbackVoiceUsed: false,
        voiceName: null,
        message: unavailableVoiceMessage(language),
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
    callbacks: VoiceSpeakCallbacks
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
    const utterance = new SpeechSynthesisUtterance(cleanSpokenText(text));
    utterance.lang = language;
    utterance.rate = 0.92;

    const voices = window.speechSynthesis.getVoices();
    const match = findMatchingVoice(voices, language);
    if (match.voice) {
      utterance.voice = match.voice;
    }

    utterance.onstart = () => {
      callbacks.onSource?.("browser");
      callbacks.onStart?.();
    };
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

export async function synthesizeBackendSpeech(
  text: string,
  language: VoiceLanguage,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal
): Promise<Blob> {
  const shortLang = language.split("-")[0] as "en" | "ta" | "hi";
  const response = await fetchImpl("/api/patient-tts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "audio/wav",
    },
    body: JSON.stringify({
      text: cleanSpokenText(text),
      language: shortLang,
    }),
    signal,
  });
  if (!response.ok) {
    let message = `Speech generation failed (${response.status}).`;
    try {
      const body = (await response.json()) as {
        detail?: string;
        error?: { message?: string };
      };
      message = body.error?.message || body.detail || message;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }
  return response.blob();
}

/**
 * Hybrid TTS provider modeled on pictadose.zip's AudioPlayer:
 * 1. Primary path: POST /api/patient-tts (Gemini TTS WAV) — speaks Tamil, Hindi,
 *    and English even when the device has no matching OS voice installed.
 * 2. Fallback path: Browser SpeechSynthesis in the selected language.
 */
export class HybridVoiceTtsProvider implements VoiceTtsProvider {
  readonly providerName = "hybrid-gemini-and-browser-tts";
  private readonly browser = new BrowserSpeechSynthesisProvider();
  private readonly fetchImpl: typeof fetch;
  private audioEl: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private abortController: AbortController | null = null;
  private activeMode: VoiceAudioSource = null;
  private requestSeq = 0;

  constructor(fetchImpl?: typeof fetch) {
    this.fetchImpl = fetchImpl ?? ((...args) => fetch(...args));
  }

  isSupported(): boolean {
    return typeof window !== "undefined";
  }

  getAvailability(language: VoiceLanguage): VoiceAvailability {
    const browserAvail = this.browser.getAvailability(language);
    if (browserAvail.available) {
      return browserAvail;
    }
    return {
      language,
      speechApiSupported: browserAvail.speechApiSupported,
      available: typeof window !== "undefined",
      exactVoiceFound: false,
      fallbackVoiceUsed: false,
      voiceName: "Backend Gemini TTS (/api/patient-tts)",
      message: null,
    };
  }

  subscribeVoicesChanged(listener: () => void): () => void {
    return this.browser.subscribeVoicesChanged(listener);
  }

  private cleanupAudio(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.audioEl) {
      this.audioEl.onplay = null;
      this.audioEl.onended = null;
      this.audioEl.onpause = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = "";
      this.audioEl = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.activeMode = null;
  }

  speak(
    text: string,
    language: VoiceLanguage,
    callbacks: VoiceSpeakCallbacks
  ): void {
    const cleaned = cleanSpokenText(text);
    if (!cleaned) {
      callbacks.onError?.("Nothing to speak.");
      return;
    }

    this.stop();
    const seq = ++this.requestSeq;
    const controller = new AbortController();
    this.abortController = controller;

    void (async () => {
      try {
        const blob = await synthesizeBackendSpeech(
          cleaned,
          language,
          this.fetchImpl,
          controller.signal
        );
        if (seq !== this.requestSeq) return;

        const url = URL.createObjectURL(blob);
        this.objectUrl = url;
        const audio = new Audio(url);
        this.audioEl = audio;
        this.activeMode = "backend";

        audio.onplay = () => {
          if (seq !== this.requestSeq) return;
          callbacks.onSource?.("backend");
          callbacks.onStart?.();
        };
        audio.onpause = () => {
          if (seq !== this.requestSeq) return;
          if (!audio.ended && audio.currentTime < audio.duration) {
            callbacks.onPause?.();
          }
        };
        audio.onended = () => {
          if (seq !== this.requestSeq) return;
          this.cleanupAudio();
          callbacks.onEnd?.();
        };
        audio.onerror = () => {
          if (seq !== this.requestSeq) return;
          this.cleanupAudio();
          this.browser.speak(cleaned, language, callbacks);
        };

        await audio.play();
      } catch (err) {
        if (seq !== this.requestSeq) return;
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        this.cleanupAudio();
        const browserAvail = this.browser.getAvailability(language);
        if (browserAvail.available) {
          this.activeMode = "browser";
          this.browser.speak(cleaned, language, callbacks);
          return;
        }
        const reason =
          err instanceof Error && err.message ? ` (${err.message})` : "";
        callbacks.onError?.(
          `${unavailableVoiceMessage(language)}${reason ? ` Backend TTS unavailable${reason}.` : ""}`
        );
      }
    })();
  }

  pause(): void {
    if (this.activeMode === "backend" && this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
      return;
    }
    this.browser.pause();
  }

  resume(): boolean {
    if (this.activeMode === "backend" && this.audioEl && this.audioEl.paused) {
      void this.audioEl.play().catch(() => undefined);
      return true;
    }
    return this.browser.resume();
  }

  stop(): void {
    this.requestSeq += 1;
    this.cleanupAudio();
    this.browser.stop();
  }
}

export function createVoiceTtsProvider(): VoiceTtsProvider {
  return new HybridVoiceTtsProvider();
}
