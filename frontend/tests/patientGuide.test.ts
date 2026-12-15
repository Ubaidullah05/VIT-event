import assert from "node:assert/strict";
import test from "node:test";
import {
  ComprehensionApiError,
  submitComprehensionResult,
} from "../src/features/patient-guide/comprehensionApi.ts";
import type { PrescriptionRecord } from "../src/features/patient-guide/types.ts";
import {
  buildComprehensionSubmitPayload,
  buildVisualPlanRows,
  buildWholeUnitOptions,
  createInitialSessionState,
  doTimeSelectionsMatch,
} from "../src/features/patient-guide/visualPlanIdentity.ts";
import {
  BrowserSpeechSynthesisProvider,
  HybridVoiceTtsProvider,
  buildApprovedMedicationSpeechText,
  buildApprovedPlanSpeechText,
  synthesizeBackendSpeech,
} from "../src/features/patient-guide/voiceSupport.ts";
import { mapPrescriptionRecord } from "../src/features/visual-plan/fromPrescriptionRecord.ts";
import { buildPlan } from "../src/features/visual-plan/plan.ts";

const SAMPLE_APPROVED_RX: PrescriptionRecord = {
  id: "rx-test-101",
  status: "approved",
  extraction_mode: "demo",
  warnings: [],
  approved_at: "2026-12-15T10:30:00.000Z",
  medicines: [
    {
      medicine_id: "med-amox",
      medicine_name: "Amoxicillin",
      strength: "500 mg",
      dose_units: 1,
      dose_unit: "capsule",
      route: "Oral",
      schedule: [
        { time_of_day: "morning", exact_time: null, food_relation: "unknown" },
        { time_of_day: "evening", exact_time: null, food_relation: "unknown" },
      ],
      duration_days: 5,
      special_instructions: null,
      confidence: {},
      warnings: [],
      review_required: false,
    },
    {
      medicine_id: "med-para",
      medicine_name: "Paracetamol",
      strength: "500 mg",
      dose_units: 2,
      dose_unit: "tablet",
      route: "Oral",
      schedule: [
        { time_of_day: "morning", exact_time: "08:00", food_relation: "after" },
        { time_of_day: "bedtime", exact_time: "22:00", food_relation: "after" },
      ],
      duration_days: 3,
      special_instructions: "Take with a full glass of water",
      confidence: {},
      warnings: [],
      review_required: false,
    },
  ],
};

test("buildVisualPlanRows reuses Member 4 exact identity and avoids inventing food cues", () => {
  const member4Result = buildPlan(mapPrescriptionRecord(SAMPLE_APPROVED_RX));
  assert.equal(member4Result.ok, true);
  if (!member4Result.ok) return;

  const rows = buildVisualPlanRows(SAMPLE_APPROVED_RX, {
    resolvedPlan: member4Result.plan,
  });
  const rowsFromDirect = buildVisualPlanRows(SAMPLE_APPROVED_RX);

  assert.equal(rows.length, 2);
  assert.deepEqual(rows, rowsFromDirect);
  assert.deepEqual(rows[0].marker, member4Result.plan.medications[0].identity);
  assert.equal(rows[0].food_relation, null); // unknown must NOT produce a food cue
  assert.deepEqual(rows[0].times_of_day, ["morning", "evening"]);

  assert.deepEqual(rows[1].marker, member4Result.plan.medications[1].identity);
  assert.equal(rows[1].food_relation, "after"); // explicit after food preserved
  assert.equal(rows[1].dose_units, 2);
  assert.equal(rows[1].dose_unit, "tablet");
});

test("buildWholeUnitOptions always includes approved whole dose without altering it", () => {
  assert.deepEqual(buildWholeUnitOptions(1), [1, 2, 3, 4]);
  assert.deepEqual(buildWholeUnitOptions(6), [1, 2, 3, 6]);
});

test("doTimeSelectionsMatch compares time cues order-independently", () => {
  assert.equal(
    doTimeSelectionsMatch(["evening", "morning"], ["morning", "evening"]),
    true
  );
  assert.equal(doTimeSelectionsMatch(["morning"], ["morning", "evening"]), false);
  assert.equal(doTimeSelectionsMatch([], ["morning"]), false);
});

test("comprehension session tracks food applicability and first-attempt payload cleanly", () => {
  const rows = buildVisualPlanRows(SAMPLE_APPROVED_RX);

  const sessionNoFood = createInitialSessionState(SAMPLE_APPROVED_RX, rows[0]);
  assert.equal(sessionNoFood.food_relation_applicable, false);
  assert.match(sessionNoFood.demo_session_id, /^demo-session-/);
  assert.match(sessionNoFood.plan_version, /^v\d+$/);

  const sessionWithFood = createInitialSessionState(SAMPLE_APPROVED_RX, rows[1]);
  assert.equal(sessionWithFood.food_relation_applicable, true);
  sessionWithFood.medicine_match = {
    attempted: true,
    correct: false,
    first_attempt_value: "med-amox",
    expected_value: "med-para",
    could_not_complete: false,
    recorded_at: "2026-12-15T10:31:00.000Z",
  };
  sessionWithFood.quantity = {
    attempted: true,
    correct: true,
    first_attempt_value: 2,
    expected_value: 2,
    could_not_complete: false,
    recorded_at: "2026-12-15T10:31:05.000Z",
  };
  sessionWithFood.timing = {
    attempted: true,
    correct: true,
    first_attempt_value: ["morning", "bedtime"],
    expected_value: ["morning", "bedtime"],
    could_not_complete: false,
    recorded_at: "2026-12-15T10:31:10.000Z",
  };
  sessionWithFood.food_relation = {
    attempted: true,
    correct: true,
    first_attempt_value: "after",
    expected_value: "after",
    could_not_complete: false,
    recorded_at: "2026-12-15T10:31:15.000Z",
  };
  sessionWithFood.staff_assistance_used = true;
  sessionWithFood.voice_support_used = true;
  sessionWithFood.voice_languages_used = ["ta-IN"];
  sessionWithFood.completed_at_ms = sessionWithFood.started_at_ms + 15000;

  const payload = buildComprehensionSubmitPayload(sessionWithFood);
  assert.equal(payload.plan_id, "rx-test-101");
  assert.equal(payload.first_attempt_medicine_match.correct, false);
  assert.equal(payload.first_attempt_medicine_match.selected_medicine_id, "med-amox");
  assert.equal(payload.first_attempt_quantity.correct, true);
  assert.equal(payload.first_attempt_timing.correct, true);
  assert.equal(payload.first_attempt_food_relation.applicable, true);
  assert.equal(payload.first_attempt_food_relation.correct, true);
  assert.equal(payload.staff_assistance_used, true);
  assert.equal(payload.voice_support_used, true);
  assert.deepEqual(payload.voice_languages_used, ["ta-IN"]);
  assert.equal(payload.completion_time_ms, 15000);
  assert.deepEqual(payload.incomplete_tasks, []);
  assert.equal(payload.observation_type, "prototype_usability_demonstration");
});

test("voice speech text uses only pharmacist-approved fields and fails gracefully when unsupported", () => {
  const amox = SAMPLE_APPROVED_RX.medicines[0];
  const para = SAMPLE_APPROVED_RX.medicines[1];

  const amoxEn = buildApprovedMedicationSpeechText(amox, "en-IN");
  assert.equal(amoxEn, "Amoxicillin 500 mg: 1 capsule, morning and evening.");
  assert.equal(amoxEn.includes("food"), false);

  const paraEn = buildApprovedMedicationSpeechText(para, "en-IN");
  assert.equal(
    paraEn,
    "Paracetamol 500 mg: 2 tablets, morning at 08:00 after food and bedtime at 22:00 after food."
  );
  assert.equal(paraEn.includes("water"), false);

  const paraTa = buildApprovedMedicationSpeechText(para, "ta-IN");
  assert.ok(paraTa.includes("Paracetamol 500 mg: 2 மாத்திரைகள்"));
  assert.ok(paraTa.includes("உணவுக்குப் பின்"));

  const paraHi = buildApprovedMedicationSpeechText(para, "hi-IN");
  assert.ok(paraHi.includes("Paracetamol 500 mg: 2 गोलियाँ"));
  assert.ok(paraHi.includes("खाने के बाद"));

  const amoxHi = buildApprovedMedicationSpeechText(amox, "hi-IN");
  assert.ok(amoxHi.includes("Amoxicillin 500 mg: 1 कैप्सूल"));
  assert.equal(amoxHi.includes("खाने"), false);

  const planEn = buildApprovedPlanSpeechText(SAMPLE_APPROVED_RX, "en-IN", "med-amox");
  assert.equal(planEn, amoxEn);

  const provider = new BrowserSpeechSynthesisProvider();
  assert.equal(provider.isSupported(), false);
  const taAvail = provider.getAvailability("ta-IN");
  assert.equal(taAvail.available, false);
  assert.ok(taAvail.message?.includes("usable without"));
  const hiAvail = provider.getAvailability("hi-IN");
  assert.equal(hiAvail.available, false);
  assert.ok(hiAvail.message?.includes("usable without"));
});

test("synthesizeBackendSpeech sends short language codes for Tamil and Hindi and strips demo label", async () => {
  let capturedBody = "";
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    capturedBody = String(init?.body ?? "");
    return new Response(new Uint8Array([82, 73, 70, 70]), {
      status: 200,
      headers: { "Content-Type": "audio/wav" },
    });
  }) as typeof fetch;

  const blob = await synthesizeBackendSpeech(
    "Paracetamol (synthetic demo): 1 गोली, सुबह.",
    "hi-IN",
    mockFetch
  );
  assert.equal(blob.size, 4);
  assert.deepEqual(JSON.parse(capturedBody), {
    text: "Paracetamol: 1 गोली, सुबह.",
    language: "hi",
  });

  const hybrid = new HybridVoiceTtsProvider(mockFetch);
  assert.equal(hybrid.providerName, "hybrid-gemini-and-browser-tts");
});

test("submitComprehensionResult treats backend response as source of truth and never fakes save", async () => {
  const rows = buildVisualPlanRows(SAMPLE_APPROVED_RX);
  const session = createInitialSessionState(SAMPLE_APPROVED_RX, rows[0]);
  const payload = buildComprehensionSubmitPayload(session);

  const okResponse = await submitComprehensionResult(payload, (async () =>
    new Response(
      JSON.stringify({ saved: true, submission_id: "sub-789" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )) as typeof fetch);
  assert.equal(okResponse.saved, true);
  assert.equal(okResponse.submission_id, "sub-789");

  await assert.rejects(
    () =>
      submitComprehensionResult(payload, (async () =>
        new Response(JSON.stringify({ detail: "Database unavailable" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        })) as typeof fetch),
    (err: unknown) =>
      err instanceof ComprehensionApiError &&
      err.status === 503 &&
      err.message.includes("Database unavailable")
  );

  await assert.rejects(
    () =>
      submitComprehensionResult(payload, (async () =>
        new Response(JSON.stringify({ saved: false, message: "Rejected" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })) as typeof fetch),
    (err: unknown) =>
      err instanceof ComprehensionApiError && err.message.includes("Rejected")
  );

  await assert.rejects(
    () =>
      submitComprehensionResult(payload, (async () => {
        throw new Error("ECONNREFUSED");
      }) as typeof fetch),
    (err: unknown) =>
      err instanceof ComprehensionApiError &&
      err.message.includes("ECONNREFUSED")
  );
});
