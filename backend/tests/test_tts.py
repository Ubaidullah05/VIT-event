"""Patient TTS endpoint tests (Gemini mocked, no paid calls)."""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import app.tts_service as tts_service
from app.main import app


class FakeModels:
    def __init__(self):
        self.calls = 0
        self.contents = []
        self.configs = []

    def generate_content(self, **kwargs):
        self.calls += 1
        self.contents.append(kwargs.get("contents"))
        self.configs.append(kwargs.get("config"))
        part = SimpleNamespace(
            inline_data=SimpleNamespace(
                data=b"\x00\x00" * 480, mime_type="audio/L16;rate=24000"
            )
        )
        return SimpleNamespace(parts=[part], text=None)


class FakeClient:
    def __init__(self):
        self.models = FakeModels()


@pytest.fixture()
def client():
    with TestClient(app) as tc:
        yield tc


@pytest.fixture()
def tts_env(monkeypatch: pytest.MonkeyPatch):
    tts_service._CACHE.clear()
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-never-sent")
    fake = FakeClient()
    monkeypatch.setattr(tts_service, "create_gemini_client", lambda _key: fake)
    return fake


def test_tts_tamil_returns_wav_and_strips_demo_label(client: TestClient, tts_env) -> None:
    response = client.post(
        "/api/patient-tts",
        json={
            "text": "Paracetamol 500 mg (synthetic demo): 1 மாத்திரை, காலை.",
            "language": "ta",
        },
    )
    assert response.status_code == 200, response.text
    assert response.headers["content-type"].startswith("audio/wav")
    assert response.content[:4] == b"RIFF"
    assert response.content[8:12] == b"WAVE"
    assert "synthetic demo" not in str(tts_env.models.contents).lower()
    assert tts_env.models.configs[0].speech_config.language_code == "ta-IN"


def test_tts_hindi_accepts_bcp47_and_caches(client: TestClient, tts_env) -> None:
    payload = {"text": "Paracetamol 500 mg: 1 गोली, सुबह.", "language": "hi-IN"}
    first = client.post("/api/patient-tts", json=payload)
    second = client.post(
        "/api/patient-tts",
        json={"text": "Paracetamol 500 mg: 1 गोली, सुबह.", "language": "hi"},
    )
    assert first.status_code == second.status_code == 200
    assert first.content[:4] == b"RIFF"
    assert tts_env.models.calls == 1
    assert tts_env.models.configs[0].speech_config.language_code == "hi-IN"


def test_tts_missing_key_is_honest_503(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    tts_service._CACHE.clear()
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    response = client.post(
        "/api/patient-tts", json={"text": "Hello", "language": "ta"}
    )

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "gemini_not_configured"


def test_tts_rejects_unknown_language(client: TestClient, tts_env) -> None:
    response = client.post(
        "/api/patient-tts", json={"text": "Hello", "language": "fr"}
    )
    assert response.status_code == 422
