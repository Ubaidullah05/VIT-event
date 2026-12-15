export type PrescriptionStatus =
  | "uploaded"
  | "extracting"
  | "needs_review"
  | "blocked"
  | "verified"
  | "approved"
  | "plan_generated";

export type TimeOfDay = "morning" | "midday" | "evening" | "bedtime";

export type FoodRelation = "before" | "with" | "after" | "none" | "unknown";

export type DoseUnit = "tablet" | "capsule";

export type RegimenFlag =
  | "prn"
  | "variable_dose"
  | "non_daily"
  | "liquid"
  | "injection"
  | "other_unsupported";

export interface MedicationScheduleEntry {
  time_of_day: TimeOfDay | null;
  exact_time: string | null;
  food_relation: FoodRelation;
}

export interface MedicationRecord {
  medicine_id: string;
  medicine_name: string;
  strength: string | null;
  dose_units: number | null;
  dose_unit: DoseUnit | null;
  route: string | null;
  frequency?: string | null;
  schedule: MedicationScheduleEntry[];
  duration_days: number | null;
  special_instructions: string | null;
  special_instructions_counselled?: boolean;
  regimen_flags?: RegimenFlag[];
  confidence: Record<string, number | null>;
  warnings: string[];
  review_required: boolean;
}

export interface PrescriptionRecord {
  id: string;
  status: PrescriptionStatus;
  version?: number;
  extraction_mode: "gemini" | "demo" | null;
  medicines: MedicationRecord[];
  warnings: string[];
  blocking_reasons?: string[];
  reviewed_by?: string | null;
  approved_by?: string | null;
  approved_at: string | null;
  approval_is_simulated?: boolean;
}

export interface UploadPrescriptionResponse {
  id: string;
  status: PrescriptionStatus;
}

export interface HealthCheckResponse {
  status: string;
  extraction_mode?: "gemini" | "demo";
}

export interface ApprovalRejectionError {
  detail?: string;
  message?: string;
  reasons?: string[];
  blocking_fields?: string[];
}

export interface ReviewSubmissionPayload {
  medicines: MedicationRecord[];
  staff_verified: boolean;
  expected_version?: number;
  reviewer?: string;
}
