import type { MedicineIdentity } from './identity';

export type TimeOfDay = 'morning' | 'midday' | 'evening' | 'bedtime';

export type FoodRelation = 'before' | 'with' | 'after' | 'none' | 'unknown';

export type DoseUnit = 'tablet' | 'capsule';

export type PrescriptionStatus = 'approved' | 'pending' | 'rejected' | 'draft';

/**
 * Untrusted schedule entry as delivered by the approved-prescription layer.
 * Values are typed loosely on purpose: the safety gate must be able to reject
 * values that do not match the supported MVP vocabulary.
 */
export interface ScheduleEntryInput {
  time_of_day: TimeOfDay | string;
  food_relation: FoodRelation | string;
}

/**
 * Untrusted medication item. Only an approved, current prescription that
 * satisfies every rule in the safety gate may be rendered.
 */
export interface MedicationInput {
  medicine_id: string;
  dose_units: number;
  dose_unit: DoseUnit | string;
  schedule: ScheduleEntryInput[];
  duration_days?: number | null;
}

/**
 * Untrusted prescription envelope. `status` and `is_current` are the
 * generation gate; `version` keeps identity assignment stable per version.
 */
export interface PrescriptionInput {
  plan_id: string;
  version: number;
  status: PrescriptionStatus | string;
  is_current: boolean;
  approved_at?: string | null;
  medications: MedicationInput[];
}

export interface ResolvedSchedule {
  time_of_day: TimeOfDay;
  food_relation: FoodRelation;
}

export interface ResolvedMedication {
  medicine_id: string;
  identity: MedicineIdentity;
  dose_units: number;
  dose_unit: DoseUnit;
  schedule: ResolvedSchedule[];
  duration_days?: number;
}

export interface ResolvedPlan {
  plan_id: string;
  version: number;
  medications: ResolvedMedication[];
  hasFood: boolean;
  hasDuration: boolean;
  maxDoseUnits: number;
}
