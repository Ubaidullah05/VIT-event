import type {
  DoseUnit,
  FoodRelation,
  MedicationRecord,
  PrescriptionRecord,
  TimeOfDay,
} from "../prescription/types";
import type { MedicineIdentity } from "../visual-plan/identity";
import type { ResolvedPlan } from "../visual-plan/types";

export type {
  DoseUnit,
  FoodRelation,
  MedicationRecord,
  MedicineIdentity,
  PrescriptionRecord,
  ResolvedPlan,
  TimeOfDay,
};

export type ExplicitFoodRelation = "before" | "with" | "after";

export interface VisualPlanRow {
  medicine_id: string;
  marker: MedicineIdentity;
  dose_units: number;
  dose_unit: DoseUnit;
  times_of_day: TimeOfDay[];
  /**
   * Present only when the approved prescription explicitly specifies
   * before / with / after food. Null otherwise so no food cue is invented.
   */
  food_relation: ExplicitFoodRelation | null;
}

/**
 * Optional resolved visual plan supplied directly by Member 4 (VisualMedicationPlan).
 * When omitted, Member 5 computes it through Member 4's `mapPrescriptionRecord` + `buildPlan`.
 */
export interface VisualPlanIdentityInput {
  resolvedPlan?: ResolvedPlan;
}

export type ComprehensionTaskKey =
  | "medicine_match"
  | "quantity"
  | "timing"
  | "food_relation";

export interface TaskObservation<T> {
  attempted: boolean;
  correct: boolean | null;
  first_attempt_value: T | null;
  expected_value: T | null;
  could_not_complete: boolean;
  recorded_at: string | null;
}

export interface StaffAssistanceRecord {
  id: string;
  task: ComprehensionTaskKey;
  timing: "before_first_attempt" | "after_first_attempt";
  note: string;
  recorded_at: string;
}

export type VoiceLanguage = "en-IN" | "ta-IN" | "hi-IN";

export interface ComprehensionSessionState {
  demo_session_id: string;
  plan_id: string;
  plan_version: string;
  target_medicine_id: string;
  started_at_ms: number;
  completed_at_ms: number | null;
  medicine_match: TaskObservation<string>;
  quantity: TaskObservation<number>;
  timing: TaskObservation<TimeOfDay[]>;
  food_relation_applicable: boolean;
  food_relation: TaskObservation<ExplicitFoodRelation>;
  staff_assistance_used: boolean;
  staff_assistance_events: StaffAssistanceRecord[];
  voice_support_used: boolean;
  voice_languages_used: VoiceLanguage[];
}

export interface ComprehensionSubmitPayload {
  plan_id: string;
  plan_version: string;
  demo_session_id: string;
  medicine_id: string;
  first_attempt_medicine_match: {
    attempted: boolean;
    correct: boolean | null;
    selected_medicine_id: string | null;
    expected_medicine_id: string;
    could_not_complete: boolean;
    recorded_at: string | null;
  };
  first_attempt_quantity: {
    attempted: boolean;
    correct: boolean | null;
    selected_units: number | null;
    expected_units: number;
    could_not_complete: boolean;
    recorded_at: string | null;
  };
  first_attempt_timing: {
    attempted: boolean;
    correct: boolean | null;
    selected_times: TimeOfDay[];
    expected_times: TimeOfDay[];
    could_not_complete: boolean;
    recorded_at: string | null;
  };
  food_relation_applicable: boolean;
  first_attempt_food_relation: {
    applicable: boolean;
    attempted: boolean;
    correct: boolean | null;
    selected_relation: ExplicitFoodRelation | null;
    expected_relation: ExplicitFoodRelation | null;
    could_not_complete: boolean;
    recorded_at: string | null;
  };
  voice_support_used: boolean;
  voice_languages_used: VoiceLanguage[];
  staff_assistance_used: boolean;
  staff_assistance_events: StaffAssistanceRecord[];
  completion_time_ms: number | null;
  incomplete_tasks: ComprehensionTaskKey[];
  observation_type: "prototype_usability_demonstration";
}

export interface ComprehensionSubmitResponse {
  saved?: boolean;
  status?: string;
  submission_id?: string;
  id?: string;
  recorded_at?: string;
  message?: string;
}
