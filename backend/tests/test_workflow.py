import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import prescription_extraction as extraction
from app.main import app


STAFF_PASSWORD = "testpass123"


def sign_in(client, role="pharmacist"):
    """Give the test client a staff session; RBAC needs a role on every request."""
    phone = "9000000001" if role == "pharmacist" else "9000000002"
    payload = {"name": f"Test {role}", "phone": phone, "password": STAFF_PASSWORD, "role": role}
    response = client.post("/api/auth/signup", json=payload)
    if response.status_code == 409:  # the shared test database already has this account
        response = client.post("/api/auth/login", json={"phone": phone, "password": STAFF_PASSWORD})
    assert response.status_code in (200, 201), response.text
    client.headers["Authorization"] = f"Bearer {response.json()['token']}"
    return response.json()["user"]


@pytest.fixture
def client():
    with TestClient(app) as c:
        sign_in(c)
        yield c


def png() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (20, 20), "white").save(buffer, "PNG")
    return buffer.getvalue()


def upload(client, patient_phone=None):
    data = {"patient_phone": patient_phone} if patient_phone else None
    r = client.post("/api/prescriptions/upload", files={"file": ("rx.png", png(), "image/png")},
                    data=data)
    assert r.status_code == 201, r.text
    return r.json()


def extracted(client, scenario="clear"):
    pid = upload(client)["id"]
    r = client.post(f"/api/prescriptions/{pid}/extract?demo_scenario={scenario}")
    assert r.status_code == 200, r.text
    return r.json()


FIELDS = ["medicine_id", "medicine_name", "strength", "dose_units", "dose_unit", "route",
          "frequency", "schedule", "duration_days", "special_instructions",
          "special_instructions_counselled", "regimen_flags"]


def review(client, record, action="verify", change=None):
    medicines = [{k: m[k] for k in FIELDS} for m in record["medicines"]]
    if change:
        change(medicines)
    return client.put(f"/api/prescriptions/{record['id']}/review", json={
        "action": action, "reviewer": "nurse-demo",
        "expected_version": record["version"], "medicines": medicines})


def approve(client, record):
    return client.post(f"/api/prescriptions/{record['id']}/approve",
                       json={"approved_by": "pharmacist-demo", "expected_version": record["version"]})


def with_plan(client):
    record = review(client, extracted(client)).json()
    assert approve(client, record).status_code == 200
    plan = client.post(f"/api/prescriptions/{record['id']}/generate-plan")
    assert plan.status_code == 200, plan.text
    return record, plan.json()


def answers(plan):
    return [{"medicine_id": i["medicine_id"],
             "chosen_identity_id": i["identity"]["identity_id"],
             "chosen_dose_units": i["slots"][0]["dose_units"],
             "chosen_times": [s["time_of_day"] for s in i["slots"]]} for i in plan["items"]]


def submit(client, plan, session="demo-1", chosen=None):
    return client.post("/api/comprehension/submit", json={
        "plan_id": plan["plan_id"], "prescription_version": plan["prescription_version"],
        "demo_session_id": session, "answers": chosen or answers(plan),
        "completion_time_seconds": 30, "assistance_given": False})


def test_full_workflow(client):
    record, plan = with_plan(client)
    base = f"/api/prescriptions/{record['id']}"
    assert client.get(base).json()["status"] == "plan_generated"
    assert client.get(base + "/visual-plan").json() == plan
    assert "Demo Medicine" not in str(plan["items"])  # text-free

    labels = client.get(base + "/package-labels").json()
    assert [l["patient_artwork"] for l in labels["labels"]] == [i["identity"] for i in plan["items"]]

    result = submit(client, plan)
    assert result.status_code == 201
    assert result.json()["correct_count"] == result.json()["total_count"] == 6
    assert submit(client, plan).status_code == 409  # only the first attempt counts
    assert len(client.get(f"/api/comprehension/results/{record['id']}").json()) == 1


def test_wrong_answers_are_graded_by_server(client):
    _, plan = with_plan(client)
    wrong = answers(plan)
    wrong[0]["chosen_dose_units"] = 2
    wrong[1]["chosen_times"] = None
    assert submit(client, plan, chosen=wrong).json()["correct_count"] == 4
    assert submit(client, plan, "demo-2", wrong[:1]).status_code == 422


def test_unclear_prescription_cannot_be_approved(client):
    record = extracted(client, "unclear")
    assert record["status"] == "needs_review"
    rejected = approve(client, record)
    assert rejected.status_code == 409
    assert rejected.json()["approved"] is False and rejected.json()["status"] == "blocked"
    assert review(client, record).json()["status"] == "blocked"


def test_blocked_record_can_be_corrected(client):
    record = review(client, extracted(client, "unclear")).json()

    def fix(medicines):
        medicines[1]["dose_units"] = 1
        medicines[1]["schedule"][0]["food_relation"] = "before"

    assert review(client, record, change=fix).json()["status"] == "verified"


@pytest.mark.parametrize("field,value", [
    ("medicine_name", ""), ("dose_units", None), ("dose_units", 0.5), ("dose_units", 7),
    ("dose_unit", None), ("route", None), ("route", "intravenous"), ("schedule", []),
    ("schedule", [{"time_of_day": None, "exact_time": None, "food_relation": "none"}]),
    ("schedule", [{"time_of_day": "morning", "exact_time": None, "food_relation": "none"}] * 2),
    ("regimen_flags", ["prn"]), ("special_instructions", "Do not crush"),
])
def test_unsafe_values_are_blocked(client, field, value):
    record = review(client, extracted(client), change=lambda m: m[0].update({field: value})).json()
    assert record["status"] == "blocked" and record["blocking_reasons"]
    assert approve(client, record).status_code == 409
    assert client.post(f"/api/prescriptions/{record['id']}/generate-plan").status_code == 409


def test_steps_cannot_be_skipped(client):
    pid = upload(client)["id"]
    base = f"/api/prescriptions/{pid}"
    assert client.post(base + "/generate-plan").status_code == 409
    assert client.get(base + "/visual-plan").status_code == 409
    assert client.post(base + "/approve",
                       json={"approved_by": "x", "expected_version": 1}).status_code == 409

    record = client.post(base + "/extract").json()
    assert approve(client, record).status_code == 409  # not verified yet
    saved = review(client, record, action="save").json()
    assert saved["status"] == "needs_review"
    assert approve(client, saved).status_code == 409
    assert client.post(base + "/extract").status_code == 409  # would overwrite corrections


def test_edit_invalidates_plan_and_labels(client):
    record, old_plan = with_plan(client)
    base = f"/api/prescriptions/{record['id']}"
    current = client.get(base).json()
    edited = review(client, current, action="save",
                    change=lambda m: m[0].update(dose_units=2)).json()
    assert edited["approved_at"] is None
    assert client.get(base + "/visual-plan").status_code == 409
    assert client.get(base + "/package-labels").status_code == 409
    assert submit(client, old_plan).status_code == 409

    verified = review(client, edited).json()
    approve(client, verified)
    new_plan = client.post(base + "/generate-plan").json()
    assert new_plan["plan_id"] != old_plan["plan_id"]
    assert new_plan["items"][0]["slots"][0]["dose_units"] == 2
    assert submit(client, old_plan).status_code == 409


def test_stale_version_is_rejected(client):
    old = extracted(client)
    new = review(client, old).json()
    assert review(client, old).status_code == 409
    assert approve(client, {**new, "version": old["version"]}).status_code == 409


def test_bad_input(client):
    def send(name, data):
        return client.post("/api/prescriptions/upload", files={"file": (name, data, "image/png")})

    assert send("a.png", b"not an image").status_code == 415
    assert send("a.png", b"").status_code == 400
    assert send("a.png", b"%PDF-" + b"0" * (10 * 1024 * 1024)).status_code == 413
    assert send("../../evil.sh.pdf", b"%PDF-1.4 demo").status_code == 201
    assert client.get("/api/prescriptions/nope").status_code == 404
    record = extracted(client)
    for bad in ({"dose_units": -1}, {"route": "x" * 50}, {"medicine_id": "made-up"}):
        assert review(client, record, change=lambda m: m[0].update(bad)).status_code == 422
    # a forgotten safety field is rejected, not silently cleared
    assert review(client, record, change=lambda m: m[0].pop("regimen_flags")).status_code == 422


def test_staff_endpoints_need_a_session():
    with TestClient(app) as anonymous:
        r = anonymous.post("/api/prescriptions/upload", files={"file": ("rx.png", png(), "image/png")})
        assert r.status_code == 401
        assert anonymous.post("/api/auth/signup", json={
            "name": "Nobody", "phone": "9000000003", "password": "short", "role": "pharmacist"
        }).status_code == 422


def test_caregiver_can_capture_but_only_pharmacist_approves(client):
    with TestClient(app) as caregiver:
        sign_in(caregiver, role="caregiver")
        record = extracted(caregiver)
        assert review(caregiver, record).status_code == 403  # verify is pharmacist-only
        saved = review(caregiver, record, action="save")
        assert saved.status_code == 200, saved.text
        assert approve(caregiver, saved.json()).status_code == 403
        # The pharmacist finishes the clinical sign-off on the caregiver's draft.
        verified = review(client, saved.json())
        assert verified.status_code == 200, verified.text
        assert approve(client, verified.json()).status_code == 200


def test_patient_sees_approved_medicines_and_timings(client):
    phone = "9876500001"
    pid = upload(client, patient_phone=phone)["id"]
    with TestClient(app) as anonymous:  # no sign-in: a patient only knows their number
        assert anonymous.get("/api/prescriptions").status_code == 401
        assert anonymous.get(f"/api/patients/{phone}/medicines").json()["prescriptions"] == []
    assert any(item["id"] == pid and item["patient_phone"] == phone for item in client.get("/api/prescriptions").json())
    client.post(f"/api/prescriptions/{pid}/extract")
    record = client.get(f"/api/prescriptions/{pid}").json()
    assert record["patient_phone"] == phone
    assert approve(client, review(client, record).json()).status_code == 200
    with TestClient(app) as patient:
        body = patient.get(f"/api/patients/{phone}/medicines").json()
    assert len(body["prescriptions"]) == 1
    medicines = body["prescriptions"][0]["medicines"]
    assert medicines and medicines[0]["medicine_name"]
    assert medicines[0]["schedule"] and medicines[0]["schedule"][0]["time_of_day"]


def test_gemini_call_and_failure(client, monkeypatch):
    """The real Gemini path, with the network call replaced by a fake."""
    monkeypatch.setenv("DEMO_MODE", "false")
    monkeypatch.setenv("GEMINI_API_KEY", "fake-key")
    demo = extraction._demo_extraction("clear").medicines[0]
    reply = extraction.GeminiPrescription(warnings=[], medicines=[extraction.GeminiMedicine(
        **demo.model_dump(include={"medicine_name", "strength", "dose_units", "route", "frequency",
                                   "schedule", "duration_days", "special_instructions"}),
        dose_unit="other", regimen_flags=[], warnings=[],
        confidence={k: 0.5 for k in extraction.GeminiConfidence.model_fields})])
    seen = {}

    class FakeClient:
        fail = False

        def __init__(self, **kwargs):
            self.models = self

        def generate_content(self, **kwargs):
            if FakeClient.fail:
                raise RuntimeError("secret detail")
            seen.update(kwargs)
            return type("R", (), {"text": reply.model_dump_json()})()

    monkeypatch.setattr(extraction.genai, "Client", FakeClient)

    FakeClient.fail = True
    pid = upload(client)["id"]
    failed = client.post(f"/api/prescriptions/{pid}/extract")
    assert failed.status_code == 502 and "secret" not in failed.text
    record = client.get(f"/api/prescriptions/{pid}").json()
    assert record["status"] == "uploaded" and record["medicines"] == []  # no silent mock data

    FakeClient.fail = False
    record = client.post(f"/api/prescriptions/{pid}/extract").json()
    medicine = record["medicines"][0]
    assert record["extraction_mode"] == "gemini" and record["status"] == "needs_review"
    assert medicine["dose_unit"] is None and medicine["regimen_flags"] == ["other_unsupported"]
    assert medicine["review_required"] and medicine["warnings"]
    assert seen["model"] and seen["config"].response_mime_type == "application/json"
