"""Unit tests for Member 3 AI prescription extraction and uncertainty detection."""

from pathlib import Path
from unittest.mock import patch

import pytest

from app import prescription_extraction as extraction
from app.visual_plan_service import find_blocking_reasons


def _conf(val: float | None = 0.96) -> extraction.GeminiConfidence:
    return extraction.GeminiConfidence(
        medicine_name=val,
        strength=val,
        dose=val,
        schedule=val,
        food_relation=val,
        duration=val,
    )


def test_1_clear_supported_prescription(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    rx_file = tmp_path / "rx.png"
    rx_file.write_bytes(b"\x89PNG\r\n\x1a\nfake")
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")

    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Metformin",
                strength="500 mg",
                dose_units=1,
                dose_unit="tablet",
                route="oral",
                frequency="twice daily",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="morning", exact_time="08:00", food_relation="with"
                    ),
                    extraction.GeminiScheduleEntry(
                        time_of_day="evening", exact_time="20:00", food_relation="with"
                    ),
                ],
                duration_days=30,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.97),
                warnings=[],
            )
        ],
    )

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = self

        def generate_content(self, **kwargs):
            return type("Resp", (), {"text": payload.model_dump_json()})()

    monkeypatch.setattr(extraction.genai, "Client", FakeClient)
    result = extraction.extract_prescription(rx_file, "image/png")

    assert result.mode == "gemini"
    assert len(result.medicines) == 1
    assert result.medicines[0].review_required is True
    assert find_blocking_reasons(result.medicines) == []


def test_2_unreadable_medicine_name() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name=None,
                strength="500 mg",
                dose_units=1,
                dose_unit="tablet",
                route="oral",
                frequency="once daily",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="morning", exact_time=None, food_relation="after"
                    )
                ],
                duration_days=5,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.3),
                warnings=["Medicine name is unreadable."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert result.medicines[0].medicine_name == ""
    assert result.medicines[0].review_required is True
    assert any("missing" in r.lower() for r in find_blocking_reasons(result.medicines))


def test_3_missing_dose_quantity() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Amoxicillin",
                strength="500 mg",
                dose_units=None,
                dose_unit="capsule",
                route="oral",
                frequency="twice daily",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="morning", exact_time=None, food_relation="after"
                    )
                ],
                duration_days=5,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.4),
                warnings=["Dose quantity is missing."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert result.medicines[0].dose_units is None
    assert any("dose" in r.lower() for r in find_blocking_reasons(result.medicines))


def test_4_ambiguous_frequency() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Atorvastatin",
                strength="10 mg",
                dose_units=1,
                dose_unit="tablet",
                route="oral",
                frequency="take regularly",
                schedule=[],
                duration_days=30,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.5),
                warnings=["Frequency is ambiguous."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert result.medicines[0].schedule == []
    assert any("administration time" in r.lower() for r in find_blocking_reasons(result.medicines))


def test_5_ambiguous_timing_not_inferred_as_morning() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Lisinopril",
                strength="10 mg",
                dose_units=1,
                dose_unit="tablet",
                route="oral",
                frequency="once daily",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day=None, exact_time=None, food_relation="unknown"
                    )
                ],
                duration_days=14,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.6),
                warnings=["Time of day not stated."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert result.medicines[0].schedule[0].time_of_day is None
    assert result.medicines[0].schedule[0].food_relation == "unknown"
    reasons = find_blocking_reasons(result.medicines)
    assert any("unclear" in r.lower() for r in reasons)


def test_6_prn_instruction_flagged_and_blocked() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Ibuprofen",
                strength="400 mg",
                dose_units=1,
                dose_unit="tablet",
                route="oral",
                frequency="as needed",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="morning", exact_time=None, food_relation="after"
                    )
                ],
                duration_days=5,
                special_instructions=None,
                regimen_flags=["prn"],
                confidence=_conf(0.9),
                warnings=["PRN dosing is unsupported for automated visual plans."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert "prn" in result.medicines[0].regimen_flags
    assert any("prn" in r.lower() for r in find_blocking_reasons(result.medicines))


def test_7_liquid_or_fractional_dose_blocked() -> None:
    payload = extraction.GeminiPrescription(
        warnings=[],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Prednisolone",
                strength="5 mg",
                dose_units=0.5,
                dose_unit="tablet",
                route="oral",
                frequency="once daily",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="morning", exact_time=None, food_relation="with"
                    )
                ],
                duration_days=5,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.9),
                warnings=[],
            ),
            extraction.GeminiMedicine(
                medicine_name="Cough Syrup",
                strength="10 mg/5ml",
                dose_units=5,
                dose_unit="other",
                route="oral",
                frequency="at bedtime",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="bedtime", exact_time=None, food_relation="none"
                    )
                ],
                duration_days=5,
                special_instructions=None,
                regimen_flags=["liquid"],
                confidence=_conf(0.9),
                warnings=[],
            ),
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert result.medicines[1].dose_unit is None
    assert "other_unsupported" in result.medicines[1].regimen_flags
    reasons = find_blocking_reasons(result.medicines)
    assert any("fractional" in r.lower() for r in reasons)
    assert any("liquid" in r.lower() for r in reasons)


def test_8_conflicting_instructions_flagged() -> None:
    payload = extraction.GeminiPrescription(
        warnings=["Conflicting dose instructions found across sections."],
        medicines=[
            extraction.GeminiMedicine(
                medicine_name="Warfarin",
                strength="2 mg",
                dose_units=None,
                dose_unit="tablet",
                route="oral",
                frequency="evening",
                schedule=[
                    extraction.GeminiScheduleEntry(
                        time_of_day="evening", exact_time=None, food_relation="none"
                    )
                ],
                duration_days=7,
                special_instructions=None,
                regimen_flags=[],
                confidence=_conf(0.35),
                warnings=["Conflicting tablet count written (1 vs 2)."],
            )
        ],
    )
    result = extraction.build_result(payload, mode="gemini")
    assert any("low confidence" in w.lower() for w in result.medicines[0].warnings)
    assert find_blocking_reasons(result.medicines)


def test_9_malformed_model_response_handled_safely(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    rx_file = tmp_path / "rx.png"
    rx_file.write_bytes(b"\x89PNG\r\n\x1a\nfake")
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")

    class MalformedClient:
        def __init__(self, **kwargs):
            self.models = self

        def generate_content(self, **kwargs):
            return type("Resp", (), {"text": "{not-valid-json"})()

    monkeypatch.setattr(extraction.genai, "Client", MalformedClient)
    with pytest.raises(extraction.ExtractionError):
        extraction.extract_prescription(rx_file, "image/png")


def test_10_gemini_unavailable_and_honest_demo_mode(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    rx_file = tmp_path / "rx.png"
    rx_file.write_bytes(b"\x89PNG\r\n\x1a\nfake")

    # Missing key -> honest demo mode
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("DEMO_MODE", raising=False)
    assert extraction.is_demo_mode() is True
    demo_res = extraction.extract_prescription(rx_file, "image/png")
    assert demo_res.mode == "demo"
    assert extraction.DEMO_WARNING in demo_res.warnings

    # Gemini timeout/failure -> raises ExtractionError, never returns fake demo data
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("DEMO_MODE", "false")
    with patch.object(
        extraction.genai, "Client", side_effect=TimeoutError("request timed out")
    ):
        with pytest.raises(extraction.ExtractionError):
            extraction.extract_prescription(rx_file, "image/png")
