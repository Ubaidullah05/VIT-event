# Member 3 — AI Prescription Extraction & Uncertainty Detection

**Primary owner:** Member 3 — AI developer  
**Primary implementation file:** `backend/app/prescription_extraction.py`  
**Product:** PictaDose  
**Track:** VIT Unscripted — Track 02, *Care for Patients Who Can't Read*

## 1. Your mission

Build the prescription-reading service that extracts only what is explicitly written in an uploaded prescription and clearly identifies uncertainty. AI is used to make the prescription information accessible to the pharmacist; **AI must not prescribe, guess or approve**.

The patient outcome is that the final plan communicates **which medicine, how much and when** without text. Your extraction service supplies verified source information for that deterministic visual process.

## 2. Ownership and boundaries

You own:

- `backend/app/prescription_extraction.py`
- Gemini prompt, provider integration, response parsing and extraction-specific validation.

Member 2 owns the API route that calls your service. Member 1 owns the review UI. You must coordinate the return schema with both of them. Do not implement a second API server or put API routes in this file.

## 3. Required service contract

Expose a clear function that Member 2 can call, such as:

```python
async def extract_prescription(
    file_path: str,
    mime_type: str,
    demo_mode: bool = False,
) -> dict:
    """Return structured extracted fields, uncertainty and extraction mode."""
```

Return data matching the shared `MedicationRecord` and `PrescriptionRecord` contract in `02_Member2_Backend_API.md`.

Each medicine should include, when explicitly present:

- Medicine name.
- Prescribed strength.
- Dose quantity and unit.
- Frequency.
- Administration time(s).
- Food relationship.
- Route.
- Duration.
- Special instructions.
- Field-level confidence/uncertainty.
- Warnings and `review_required` status.

Use `null` for missing or unreadable values. Do not substitute a guess.

## 4. Gemini behaviour

Use Gemini from the backend only. Read the API key from an environment variable (for example `GEMINI_API_KEY`). Never put the key in frontend code, Git history, logs or screenshots.

The model instruction must explicitly require:

1. Extract text/instructions visible in the supplied prescription only.
2. Preserve the source meaning; do not reinterpret vague handwriting.
3. Return valid structured JSON matching the agreed schema.
4. Return `null` for fields that cannot be read or are absent.
5. Mark uncertainty and explain the uncertainty in a warning.
6. Never recommend medicine, dose, frequency, timing or food instructions.
7. Never diagnose or make a clinical decision.
8. Never claim that an extracted field is certain merely because a plausible value exists.

Validate the returned JSON with Pydantic or equivalent strict validation. Handle malformed JSON, empty responses, API timeouts, rate limits, unsupported files and provider errors without crashing the application.

Do not treat a model-generated numeric confidence score as a calibrated clinical probability. It is an uncertainty signal for review only.

## 5. Ambiguity and safety detection

Set `review_required = true` and add clear warnings when:

- Handwriting cannot be read confidently.
- Medicine name or strength is unclear.
- Dose quantity is missing or unclear.
- Frequency is absent or ambiguous.
- Exact administration time/period is unclear.
- Food relationship is not stated but might be important.
- Route is missing or unclear.
- Duration is unclear when required.
- Different parts of the prescription conflict.

Do not infer that a medicine is taken in the morning simply because it is once daily. Do not convert vague terms into a schedule without explicit support. If exact time-of-day mapping cannot be safely established, return it as unclear and let the plan-generation gate block it.

## 6. Hackathon MVP eligibility limits

The first prototype should support only fixed, simple oral schedules with clearly specified whole-tablet or whole-capsule quantities and unambiguous timing.

Flag or block automatic plan generation for:

- PRN / as-needed dosing.
- Variable or tapering doses.
- Complex liquid dosing.
- Fractional or split tablets.
- Injections or non-oral routes.
- Ambiguous timing or frequency.
- Missing/unclear dose.
- Conflicting instructions.
- Any regimen that cannot be represented safely with the available pictograms.

Your responsibility is to surface facts and uncertainty. Member 2 enforces the workflow gate; Member 4 must not create a plan for blocked data.

## 7. Honest demo mode

The prototype must work if Gemini is unavailable.

Provide deterministic synthetic extraction data for a clearly labelled sample prescription. Return:

```json
{
  "extraction_mode": "demo",
  "warnings": ["DEMO DATA — not extracted from a live prescription"],
  "medicines": []
}
```

For real Gemini extraction, label the mode as `gemini`. Never display demo values as live AI output. Use a fictional sample patient and fictional prescription data.

## 8. Testing

Create test fixtures for:

1. Clear supported prescription.
2. Unreadable medicine name.
3. Missing dose quantity.
4. Ambiguous frequency.
5. Ambiguous timing.
6. PRN instruction.
7. Liquid or fractional dose.
8. Conflicting instructions.
9. Malformed model response.
10. Gemini unavailable / timeout.

Expected behaviour for unsafe/unclear cases is a warning or block, not a guessed value.

## 9. Acceptance checklist

- [ ] Service accepts a prescription file and returns structured data.
- [ ] Output matches the shared schema.
- [ ] Missing values are `null`, not guessed.
- [ ] Unclear fields include warnings and require review.
- [ ] Gemini is called only from the backend.
- [ ] API key is read from environment variables.
- [ ] Malformed or unavailable AI responses are handled safely.
- [ ] Demo mode works without a Gemini key and is labelled honestly.
- [ ] Unsupported regimens are flagged for the downstream safety gate.
- [ ] No diagnosis, prescribing or treatment recommendation is generated.

## 10. Demo contribution

Explain what Gemini reads, what structured fields it returns, how uncertainty is detected, and why pharmacist review remains mandatory. Show one clear sample and one ambiguous sample that is correctly blocked rather than guessed.
