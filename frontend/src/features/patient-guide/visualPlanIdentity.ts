import { mapPrescriptionRecord } from "../visual-plan/fromPrescriptionRecord";
import { buildPlan } from "../visual-plan/plan";
import type {
  ComprehensionSessionState,
  ComprehensionSubmitPayload,
  ComprehensionTaskKey,
  ExplicitFoodRelation,
  FoodRelation,
  PrescriptionRecord,
  ResolvedPlan,
  TimeOfDay,
  VisualPlanIdentityInput,
  VisualPlanRow,
} from "./types";

const TIME_ORDER: Record<TimeOfDay, number> = {
  morning: 0,
  midday: 1,
  evening: 2,
  bedtime: 3,
};

export function isExplicitFoodRelation(
  relation: FoodRelation | null | undefined
): relation is ExplicitFoodRelation {
  return relation === "before" || relation === "with" || relation === "after";
}

/**
 * Resolves Member 4's authoritative `ResolvedPlan` directly from the approved
 * `PrescriptionRecord` (or uses an already-built `ResolvedPlan` if passed in).
 * Guarantees Member 5 never introduces a second symbol mapping.
 */
export function resolveMember4Plan(
  prescription: PrescriptionRecord,
  member4Identity?: VisualPlanIdentityInput
): ResolvedPlan | null {
  if (member4Identity?.resolvedPlan) {
    return member4Identity.resolvedPlan;
  }
  const input = mapPrescriptionRecord(prescription);
  const built = buildPlan(input);
  return built.ok ? built.plan : null;
}

export function buildVisualPlanRows(
  prescription: PrescriptionRecord,
  member4Identity?: VisualPlanIdentityInput
): VisualPlanRow[] {
  const plan = resolveMember4Plan(prescription, member4Identity);
  if (!plan) {
    return [];
  }

  return plan.medications.map((med) => {
    const uniqueTimes = Array.from(
      new Set(med.schedule.map((entry) => entry.time_of_day))
    ).sort((a, b) => TIME_ORDER[a] - TIME_ORDER[b]);

    let explicitFood: ExplicitFoodRelation | null = null;
    for (const entry of med.schedule) {
      if (isExplicitFoodRelation(entry.food_relation)) {
        explicitFood = entry.food_relation;
        break;
      }
    }

    return {
      medicine_id: med.medicine_id,
      marker: med.identity,
      dose_units: med.dose_units,
      dose_unit: med.dose_unit,
      times_of_day: uniqueTimes,
      food_relation: explicitFood,
    };
  });
}

/**
 * Generates positive whole-unit quantity choices for Task 2 ("How much?").
 * Never alters or invents half-doses; always includes the approved dose_units.
 */
export function buildWholeUnitOptions(expectedUnits: number): number[] {
  const base = [1, 2, 3, 4];
  if (base.includes(expectedUnits)) {
    return base;
  }
  const merged = Array.from(new Set([...base.slice(0, 3), expectedUnits]));
  return merged.sort((a, b) => a - b);
}

export function doTimeSelectionsMatch(
  selected: TimeOfDay[],
  expected: TimeOfDay[]
): boolean {
  if (selected.length === 0 || selected.length !== expected.length) {
    return false;
  }
  const expectedSet = new Set(expected);
  return selected.every((t) => expectedSet.has(t));
}

export function createAnonymousDemoSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `demo-session-${Date.now().toString(36)}-${rand}`;
}

export function createInitialSessionState(
  prescription: PrescriptionRecord,
  targetRow: VisualPlanRow,
  member4Identity?: VisualPlanIdentityInput
): ComprehensionSessionState {
  const resolvedPlan = resolveMember4Plan(prescription, member4Identity);
  const planId = resolvedPlan?.plan_id || prescription.id;
  const planVersion = resolvedPlan
    ? `v${resolvedPlan.version}`
    : prescription.approved_at || "approved-v1";
  const foodApplicable = targetRow.food_relation !== null;

  return {
    demo_session_id: createAnonymousDemoSessionId(),
    plan_id: planId,
    plan_version: planVersion,
    target_medicine_id: targetRow.medicine_id,
    started_at_ms: Date.now(),
    completed_at_ms: null,
    medicine_match: {
      attempted: false,
      correct: null,
      first_attempt_value: null,
      expected_value: targetRow.medicine_id,
      could_not_complete: false,
      recorded_at: null,
    },
    quantity: {
      attempted: false,
      correct: null,
      first_attempt_value: null,
      expected_value: targetRow.dose_units,
      could_not_complete: false,
      recorded_at: null,
    },
    timing: {
      attempted: false,
      correct: null,
      first_attempt_value: null,
      expected_value: targetRow.times_of_day,
      could_not_complete: false,
      recorded_at: null,
    },
    food_relation_applicable: foodApplicable,
    food_relation: {
      attempted: false,
      correct: null,
      first_attempt_value: null,
      expected_value: targetRow.food_relation,
      could_not_complete: false,
      recorded_at: null,
    },
    staff_assistance_used: false,
    staff_assistance_events: [],
    voice_support_used: false,
    voice_languages_used: [],
  };
}

export function getIncompleteTasks(
  session: ComprehensionSessionState
): ComprehensionTaskKey[] {
  const incomplete: ComprehensionTaskKey[] = [];
  if (
    session.medicine_match.could_not_complete ||
    !session.medicine_match.attempted
  ) {
    incomplete.push("medicine_match");
  }
  if (session.quantity.could_not_complete || !session.quantity.attempted) {
    incomplete.push("quantity");
  }
  if (session.timing.could_not_complete || !session.timing.attempted) {
    incomplete.push("timing");
  }
  if (
    session.food_relation_applicable &&
    (session.food_relation.could_not_complete || !session.food_relation.attempted)
  ) {
    incomplete.push("food_relation");
  }
  return incomplete;
}

export function buildComprehensionSubmitPayload(
  session: ComprehensionSessionState
): ComprehensionSubmitPayload {
  const endMs = session.completed_at_ms ?? Date.now();
  const completionTimeMs = Math.max(0, endMs - session.started_at_ms);

  return {
    plan_id: session.plan_id,
    plan_version: session.plan_version,
    demo_session_id: session.demo_session_id,
    medicine_id: session.target_medicine_id,
    first_attempt_medicine_match: {
      attempted: session.medicine_match.attempted,
      correct: session.medicine_match.correct,
      selected_medicine_id: session.medicine_match.first_attempt_value,
      expected_medicine_id:
        session.medicine_match.expected_value ?? session.target_medicine_id,
      could_not_complete: session.medicine_match.could_not_complete,
      recorded_at: session.medicine_match.recorded_at,
    },
    first_attempt_quantity: {
      attempted: session.quantity.attempted,
      correct: session.quantity.correct,
      selected_units: session.quantity.first_attempt_value,
      expected_units: session.quantity.expected_value ?? 1,
      could_not_complete: session.quantity.could_not_complete,
      recorded_at: session.quantity.recorded_at,
    },
    first_attempt_timing: {
      attempted: session.timing.attempted,
      correct: session.timing.correct,
      selected_times: session.timing.first_attempt_value ?? [],
      expected_times: session.timing.expected_value ?? [],
      could_not_complete: session.timing.could_not_complete,
      recorded_at: session.timing.recorded_at,
    },
    food_relation_applicable: session.food_relation_applicable,
    first_attempt_food_relation: {
      applicable: session.food_relation_applicable,
      attempted: session.food_relation.attempted,
      correct: session.food_relation_applicable
        ? session.food_relation.correct
        : null,
      selected_relation: session.food_relation_applicable
        ? session.food_relation.first_attempt_value
        : null,
      expected_relation: session.food_relation_applicable
        ? session.food_relation.expected_value
        : null,
      could_not_complete: session.food_relation_applicable
        ? session.food_relation.could_not_complete
        : false,
      recorded_at: session.food_relation_applicable
        ? session.food_relation.recorded_at
        : null,
    },
    voice_support_used: session.voice_support_used,
    voice_languages_used: session.voice_languages_used,
    staff_assistance_used: session.staff_assistance_used,
    staff_assistance_events: session.staff_assistance_events,
    completion_time_ms: completionTimeMs,
    incomplete_tasks: getIncompleteTasks(session),
    observation_type: "prototype_usability_demonstration",
  };
}
