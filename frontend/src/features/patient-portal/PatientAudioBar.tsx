import React, { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { useLanguage } from "../i18n";
import {
  createVoiceTtsProvider,
  type VoiceAudioSource,
  type VoicePlaybackStatus,
} from "../patient-guide/voiceSupport";
import "./PatientAudioBar.css";

export interface PatientAudioTrack {
  id: string;
  title: string;
  text: string;
}

interface PatientAudioBarProps {
  track: PatientAudioTrack | null;
  onClose: () => void;
  onStatusChange?: (status: VoicePlaybackStatus) => void;
}

export const PatientAudioBar: React.FC<PatientAudioBarProps> = ({
  track,
  onClose,
  onStatusChange,
}) => {
  const { languageLabel, voiceLanguage, t } = useLanguage();
  const provider = useMemo(() => createVoiceTtsProvider(), []);
  const [status, setStatus] = useState<VoicePlaybackStatus>("idle");
  const [source, setSource] = useState<VoiceAudioSource>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateStatus = (next: VoicePlaybackStatus) => {
    setStatus(next);
    onStatusChange?.(next);
  };

  useEffect(() => {
    if (!track) {
      provider.stop();
      setStatus("idle");
      setSource(null);
      setErrorMsg(null);
      onStatusChange?.("idle");
      return;
    }

    setErrorMsg(null);
    setSource(null);
    updateStatus("idle");
    provider.speak(track.text, voiceLanguage, {
      onSource: (src) => setSource(src),
      onStart: () => updateStatus("playing"),
      onPause: () => updateStatus("paused"),
      onResume: () => updateStatus("playing"),
      onEnd: () => updateStatus("idle"),
      onError: (msg) => {
        setErrorMsg(msg);
        updateStatus("error");
      },
    });

    return () => {
      provider.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, voiceLanguage, provider]);

  if (!track) return null;

  const handleTogglePlay = () => {
    if (status === "playing") {
      provider.pause();
      updateStatus("paused");
      return;
    }
    if (status === "paused" && provider.resume()) {
      updateStatus("playing");
      return;
    }
    setErrorMsg(null);
    provider.speak(track.text, voiceLanguage, {
      onSource: (src) => setSource(src),
      onStart: () => updateStatus("playing"),
      onPause: () => updateStatus("paused"),
      onResume: () => updateStatus("playing"),
      onEnd: () => updateStatus("idle"),
      onError: (msg) => {
        setErrorMsg(msg);
        updateStatus("error");
      },
    });
  };

  const handleStopAndClose = () => {
    provider.stop();
    updateStatus("idle");
    onClose();
  };

  return (
    <div className="pt-audio-dock" role="region" aria-label={t.common.listen}>
      <div className="pt-audio-card">
        <button
          type="button"
          className="pt-audio-main-btn"
          onClick={handleTogglePlay}
          aria-label={status === "playing" ? t.common.pause : t.common.play}
        >
          {status === "playing" ? (
            <Pause size={22} aria-hidden="true" />
          ) : status === "idle" ? (
            <RotateCcw size={20} aria-hidden="true" />
          ) : (
            <Play size={22} aria-hidden="true" />
          )}
        </button>

        <div className="pt-audio-meta">
          <div className="pt-audio-title">
            <Volume2 size={15} aria-hidden="true" />
            <span>{track.title}</span>
          </div>
          <div className="pt-audio-sub">
            {errorMsg
              ? errorMsg
              : source === "backend"
                ? `${languageLabel} · ${t.common.generatedAudioLabel}`
                : source === "browser"
                  ? `${languageLabel} · ${t.common.deviceAudioLabel}`
                  : `${languageLabel} · ${t.common.preparingAudio}`}
          </div>
        </div>

        <button
          type="button"
          className="pt-audio-icon-btn"
          onClick={() => {
            provider.stop();
            updateStatus("idle");
          }}
          aria-label={t.common.stop}
          title={t.common.stop}
        >
          <Square size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="pt-audio-icon-btn"
          onClick={handleStopAndClose}
          aria-label={t.common.closeAudio}
          title={t.common.closeAudio}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
