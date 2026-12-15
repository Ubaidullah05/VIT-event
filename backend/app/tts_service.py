"""Server-side speech synthesis for the patient Listen feature.

Browsers without a Tamil or Hindi system voice cannot speak those languages
via browser SpeechSynthesis. This service generates real audio with the
configured Gemini TTS model instead, wraps returned PCM in a WAV container,
and caches by text+language+model so repeated listens of the same dose sentence
cost one provider call. The frontend falls back to browser speechSynthesis when
this service is unavailable.
"""

from __future__ import annotations

import hashlib
import io
import os
import re
import threading
import wave
from collections.abc import Callable
from typing import Any

from google import genai
from google.genai import types

DEFAULT_TTS_MODEL = "gemini-3.8-flash-tts"

LANGUAGE_LOCALES: dict[str, str] = {
    "en": "en-IN",
    "en-in": "en-IN",
    "hi": "hi-IN",
    "hi-in": "hi-IN",
    "ta": "ta-IN",
    "ta-in": "ta-IN",
}

_CACHE: dict[str, bytes] = {}
_CACHE_MAX = 128
_GEN_LOCK = threading.Lock()


class TtsError(Exception):
    """Base error for speech synthesis failures."""

    status_code = 500
    code = "tts_error"

    def __init__(self, message: str, *, status_code: int | None = None, code: str | None = None):
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code


class TtsNotConfiguredError(TtsError):
    status_code = 503
    code = "gemini_not_configured"


class TtsProviderError(TtsError):
    status_code = 502
    code = "tts_failed"


def normalize_language_locale(language: str) -> str:
    """Map supported short codes (en/hi/ta) or BCP-47 locales to en-IN/hi-IN/ta-IN."""
    locale = LANGUAGE_LOCALES.get(language.strip().lower())
    if not locale:
        raise TtsError(
            f"Unsupported speech language '{language}'.",
            status_code=422,
            code="invalid_language",
        )
    return locale


def clean_spoken_text(text: str) -> str:
    """Never read demo labelling aloud."""
    cleaned = re.sub(r"\s*\(synthetic demo\)", "", text, flags=re.IGNORECASE)
    return re.sub(r"\s{2,}", " ", cleaned).strip()


def _pcm_to_wav(pcm: bytes, rate: int = 24000) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(pcm)
    return buffer.getvalue()


def _extract_audio(response: Any) -> bytes:
    parts = getattr(response, "parts", None) or []
    for part in parts:
        inline = getattr(part, "inline_data", None)
        if inline is None:
            continue
        data = getattr(inline, "data", None)
        if not data:
            continue
        mime = (getattr(inline, "mime_type", "") or "").lower()
        if "wav" in mime:
            return bytes(data)
        match = re.search(r"rate=(\d+)", mime)
        rate = int(match.group(1)) if match else 24000
        return _pcm_to_wav(bytes(data), rate)
    raise ValueError("no audio part in TTS response")


def create_gemini_client(api_key: str):
    """Build the Google Gen AI client on v1beta for speech_config (patch point for tests)."""
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=60_000, api_version="v1beta"),
    )


def synthesize_speech(
    text: str,
    language: str,
    *,
    client_factory: Callable[[str], Any] | None = None,
) -> bytes:
    """Return WAV bytes for `text` in `language` (en/hi/ta or en-IN/hi-IN/ta-IN)."""
    locale = normalize_language_locale(language)
    cleaned = clean_spoken_text(text)
    if not cleaned:
        raise TtsError("Nothing to speak.", status_code=422, code="empty_text")

    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise TtsNotConfiguredError(
            "Speech synthesis is not configured: GEMINI_API_KEY is missing on the server."
        )

    model = (os.getenv("GEMINI_TTS_MODEL") or DEFAULT_TTS_MODEL).strip() or DEFAULT_TTS_MODEL
    cache_key = hashlib.sha256(
        f"{model}|{locale}|{cleaned}".encode("utf-8")
    ).hexdigest()
    if cache_key in _CACHE:
        return _CACHE[cache_key]

    with _GEN_LOCK:
        if cache_key in _CACHE:
            return _CACHE[cache_key]
        return _generate_locked(api_key, model, cleaned, locale, cache_key, client_factory)


def _generate_locked(
    api_key: str,
    model: str,
    cleaned: str,
    locale: str,
    cache_key: str,
    client_factory: Callable[[str], Any] | None = None,
) -> bytes:
    try:
        factory = client_factory or create_gemini_client
        client = factory(api_key)
        config = types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                language_code=locale,
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name="Kore"
                    )
                ),
            ),
        )
        # One retry absorbs transient provider 429/503 responses.
        last_error: Exception | None = None
        wav_bytes = b""
        for _attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=cleaned,
                    config=config,
                )
                wav_bytes = _extract_audio(response)
                break
            except Exception as exc:  # noqa: BLE001 - retried, then mapped below
                last_error = exc
        if not wav_bytes:
            raise last_error or ValueError("empty TTS response")
    except TtsError:
        raise
    except Exception as exc:  # provider details never reach clients
        raise TtsProviderError("Speech generation failed at the provider.") from exc

    if len(_CACHE) >= _CACHE_MAX:
        _CACHE.pop(next(iter(_CACHE)))
    _CACHE[cache_key] = wav_bytes
    return wav_bytes
