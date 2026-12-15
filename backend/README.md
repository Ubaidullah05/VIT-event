# PictaDose backend

Hackathon prototype. Demo data and approvals are **simulated**. Not for clinical use.

## 1. Install (Python 3.10 or newer)

Open a terminal in the `backend` folder.

macOS / Linux:

    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    cp .env.example .env

Windows (PowerShell):

    py -m venv .venv
    .venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    copy .env.example .env

If PowerShell refuses to activate, run `Set-ExecutionPolicy -Scope Process RemoteSigned` first.

## 2. Run

    uvicorn app.main:app --reload

- Health check: http://127.0.0.1:8000/api/health
- Swagger UI (try every endpoint in the browser): http://127.0.0.1:8000/docs
- Tests: `python -m pytest`

The database (`pictadose.db`) and `uploads/` are created automatically.

## 3. Demo mode and Gemini

| `.env` | Result |
|---|---|
| no `GEMINI_API_KEY` | demo mode (mock data, works offline) |
| key set | real Gemini extraction |
| key set and `DEMO_MODE=true` | demo mode |

`/api/health` shows the active mode. Restart the server after editing `.env`.
If a real Gemini call fails you get an error (502), never mock data in its place.

In demo mode, `?demo_scenario=unclear` on `/extract` produces an unreadable dose,
so you can show approval being blocked.

## 4. Workflow

    uploaded -> extracting -> needs_review -> verified -> approved -> plan_generated
                                   |             (blocked: fix with another review)

- `review` with `"action": "save"` keeps the record in `needs_review`.
- `review` with `"action": "verify"` gives `verified`, or `blocked` with reasons.
- Any review after approval returns to the start of review and invalidates the plan and labels.
- `version` goes up on every review. Send it back as `expected_version`, so nobody
  approves data that changed while they were looking at it.

## 5. Example requests (macOS / Linux; on Windows use Swagger UI)

Set `ID` to the `id` returned by the upload.

    curl http://127.0.0.1:8000/api/health
    # {"status":"ok","extraction_mode":"demo"}

    curl -F "file=@prescription.jpg" http://127.0.0.1:8000/api/prescriptions/upload
    # 201 {"id":"a5c4...","status":"uploaded","version":1,"medicines":[],...}

    ID=paste-id-here

    curl -X POST http://127.0.0.1:8000/api/prescriptions/$ID/extract
    # 200 {"status":"needs_review","extraction_mode":"demo","medicines":[...]}

    curl http://127.0.0.1:8000/api/prescriptions/$ID

### Review

`PUT /api/prescriptions/{id}/review`. Send the **complete** medicine list, built from the
GET response. Keep each `medicine_id` (use `null` for a medicine you add; leave one out to
remove it). Do not send `confidence`, `warnings` or `review_required`.

```json
{
  "action": "verify",
  "reviewer": "nurse-demo",
  "expected_version": 1,
  "medicines": [
    {
      "medicine_id": "65f2ff7b361c463ca085e1b72910f249",
      "medicine_name": "Demo Medicine A",
      "strength": "500 mg",
      "dose_units": 1,
      "dose_unit": "tablet",
      "route": "oral",
      "frequency": "twice daily",
      "schedule": [
        {"time_of_day": "morning", "exact_time": null, "food_relation": "after"},
        {"time_of_day": "evening", "exact_time": null, "food_relation": "after"}
      ],
      "duration_days": 5,
      "special_instructions": null,
      "special_instructions_counselled": false,
      "regimen_flags": []
    }
  ]
}
```

Response: the record, now `"status": "verified"`, `"version": 2`.

### Approve, plan, labels

    curl -X POST http://127.0.0.1:8000/api/prescriptions/$ID/approve \
      -H "Content-Type: application/json" \
      -d '{"approved_by":"pharmacist-demo","expected_version":2}'
    # 200 {"status":"approved","approval_is_simulated":true,...}

A rejection is HTTP 409:

```json
{"approved": false, "status": "blocked",
 "reasons": ["Medicine 2 (Demo Medicine B): Dose is missing or unclear."]}
```

    curl -X POST http://127.0.0.1:8000/api/prescriptions/$ID/generate-plan
    curl http://127.0.0.1:8000/api/prescriptions/$ID/visual-plan

```json
{
  "plan_id": "c8cb...", "prescription_id": "a5c4...", "prescription_version": 2,
  "validation_status": "valid", "blocking_reasons": [], "notices": [],
  "items": [{
    "medicine_id": "65f2...",
    "identity": {"identity_id": "blue-circle-star", "color": "blue",
                 "color_hex": "#0072B2", "shape": "circle", "symbol": "star"},
    "slots": [{"time_of_day": "morning", "time_icon": "sunrise",
               "food_icon": "plate_then_pill", "exact_time": null,
               "dose_units": 1, "dose_icon": "tablet"}],
    "duration_days": 5
  }]
}
```

    curl http://127.0.0.1:8000/api/prescriptions/$ID/package-labels

```json
{"plan_id": "c8cb...", "prescription_id": "a5c4...", "prescription_version": 2,
 "labels": [{"medicine_id": "65f2...",
   "patient_artwork": {"identity_id": "blue-circle-star", "color": "blue",
                       "color_hex": "#0072B2", "shape": "circle", "symbol": "star"},
   "staff_reference": {"medicine_name": "Demo Medicine A", "strength": "500 mg"}}]}
```

### Comprehension check

`POST /api/comprehension/submit`: one answer per medicine in the plan. `null` means the
patient did not know. The server does the grading. Use anonymous `demo-...` session IDs.

```json
{
  "plan_id": "c8cb...",
  "prescription_version": 2,
  "demo_session_id": "demo-1",
  "assistance_given": false,
  "completion_time_seconds": 40,
  "answers": [{"medicine_id": "65f2...", "chosen_identity_id": "blue-circle-star",
               "chosen_dose_units": 1, "chosen_times": ["morning", "evening"]}]
}
```

Response (201): each answer with `which_medicine_correct`, `how_much_correct`,
`when_correct`, plus `correct_count` and `total_count`.

Staff view: `GET /api/comprehension/results/{prescription_id}`

## 6. Errors

| Code | Meaning |
|---|---|
| 400 / 413 / 415 | empty file / too large / wrong type |
| 404 | not found, or no plan generated yet |
| 409 | wrong step, stale version or plan, blocked, or duplicate attempt |
| 422 | invalid request body |
| 502 | Gemini failed; retry |

## 7. For the frontend team

- `items` and `patient_artwork` are text-free. Values like `"sunrise"` or `"star"` are
  **icon keys**: draw the picture, never print the word.
- `notices` and `staff_reference` are for staff screens only.
- Only `http://localhost:3000` and `:5173` are allowed by default (`ALLOWED_ORIGINS`).

## 8. Changes to the agreed data contract (please tell your team)

- Added status `plan_generated`.
- Added to the record: `version`, `blocking_reasons`, `reviewed_by`, `approved_by`,
  `approval_is_simulated`.
- Added to a medicine: `frequency`, `regimen_flags`, `special_instructions_counselled`.
- Added `GET /api/comprehension/results/{prescription_id}`.

## 9. MVP safety choices (confirm with your team)

Approval is blocked for: missing name, dose, unit, route, time or food instruction;
fractional doses or more than 6 per intake; two doses in one time of day; more than 8
medicines; PRN, variable, non-daily, liquid or injection; and special instructions that
staff have not marked as explained to the patient. A missing **duration** does not block;
it is listed in `notices`.

## 10. Known limitations

- **No login.** Anyone who can reach the server can review and approve. Keep it on your
  own machine and do not deploy it publicly.
- Use synthetic prescriptions only. Real mode sends the uploaded file to Google.
- Upload and database files are not encrypted or automatically deleted.
- No database migrations: delete `pictadose.db` if you change `models.py`.
- Run a single server process.
