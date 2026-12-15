import type {
  DoseUnit,
  MedicationInput,
  PrescriptionInput,
  TimeOfDay,
} from './types';

export const MAX_MEDICATIONS = 8;
export const MAX_DOSE_UNITS = 12;
export const MAX_DURATION_DAYS = 90;

export const SUPPORTED_TIMES: readonly TimeOfDay[] = [
  'morning',
  'midday',
  'evening',
  'bedtime',
];

/**
 * `unknown` is accepted as "not stated". It is normalised to `none` so that no
 * food cue is invented; it does not block an otherwise safe schedule.
 */
export const SUPPORTED_FOOD_RELATIONS: readonly string[] = [
  'before',
  'with',
  'after',
  'none',
  'unknown',
];

export const SUPPORTED_DOSE_UNITS: readonly DoseUnit[] = ['tablet', 'capsule'];

export interface GateError {
  code: string;
  message: string;
  medicine_id?: string;
}

export interface GateResult {
  ok: boolean;
  errors: GateError[];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isSupportedTime(value: unknown): value is TimeOfDay {
  return (
    typeof value === 'string' &&
    (SUPPORTED_TIMES as readonly string[]).includes(value)
  );
}

function isSupportedFoodRelation(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    SUPPORTED_FOOD_RELATIONS.includes(value)
  );
}

function isSupportedDoseUnit(value: unknown): value is DoseUnit {
  return (
    typeof value === 'string' &&
    (SUPPORTED_DOSE_UNITS as readonly string[]).includes(value)
  );
}

function validateMedication(
  medication: MedicationInput,
  index: number,
  seenMedicineIds: Set<string>,
): GateError[] {
  const errors: GateError[] = [];
  const fallbackId = `item-${index + 1}`;

  if (!isNonEmptyString(medication.medicine_id)) {
    errors.push({
      code: 'medicine-id-missing',
      message: `Medication ${index + 1} has no medicine_id.`,
      medicine_id: fallbackId,
    });
  } else if (seenMedicineIds.has(medication.medicine_id)) {
    errors.push({
      code: 'medicine-id-duplicate',
      message: `Medicine "${medication.medicine_id}" appears more than once.`,
      medicine_id: medication.medicine_id,
    });
  } else {
    seenMedicineIds.add(medication.medicine_id);
  }

  const medicineId = isNonEmptyString(medication.medicine_id)
    ? medication.medicine_id
    : fallbackId;

  if (
    !Number.isInteger(medication.dose_units) ||
    medication.dose_units < 1
  ) {
    errors.push({
      code: 'dose-units-invalid',
      message: `"${medicineId}" must have a positive whole-number dose. Fractional, split-tablet or liquid quantities are not supported.`,
      medicine_id: medicineId,
    });
  } else if (medication.dose_units > MAX_DOSE_UNITS) {
    errors.push({
      code: 'dose-units-too-large',
      message: `"${medicineId}" dose of ${medication.dose_units} units is too large to show safely with unit pictograms (max ${MAX_DOSE_UNITS}).`,
      medicine_id: medicineId,
    });
  }

  if (!isSupportedDoseUnit(medication.dose_unit)) {
    errors.push({
      code: 'dose-unit-invalid',
      message: `"${medicineId}" must be a tablet or capsule.`,
      medicine_id: medicineId,
    });
  }

  if (!Array.isArray(medication.schedule) || medication.schedule.length === 0) {
    errors.push({
      code: 'schedule-missing',
      message: `"${medicineId}" has no verified administration time.`,
      medicine_id: medicineId,
    });
  } else {
    const seenTimes = new Set<string>();
    medication.schedule.forEach((entry, entryIndex) => {
      if (!isSupportedTime(entry.time_of_day)) {
        errors.push({
          code: 'time-of-day-unsupported',
          message: `"${medicineId}" schedule entry ${entryIndex + 1} uses an unsupported time of day. Only morning, midday, evening and bedtime can be shown safely.`,
          medicine_id: medicineId,
        });
      } else if (seenTimes.has(entry.time_of_day)) {
        errors.push({
          code: 'time-of-day-duplicate',
          message: `"${medicineId}" lists ${entry.time_of_day} more than once, which is ambiguous.`,
          medicine_id: medicineId,
        });
      } else {
        seenTimes.add(entry.time_of_day);
      }

      if (!isSupportedFoodRelation(entry.food_relation)) {
        errors.push({
          code: 'food-relation-unsupported',
          message: `"${medicineId}" schedule entry ${entryIndex + 1} uses an unsupported food relationship.`,
          medicine_id: medicineId,
        });
      }
    });
  }

  if (
    medication.duration_days !== undefined &&
    medication.duration_days !== null
  ) {
    if (
      !Number.isInteger(medication.duration_days) ||
      medication.duration_days < 1
    ) {
      errors.push({
        code: 'duration-invalid',
        message: `"${medicineId}" duration must be a positive whole number of days.`,
        medicine_id: medicineId,
      });
    } else if (medication.duration_days > MAX_DURATION_DAYS) {
      errors.push({
        code: 'duration-too-long',
        message: `"${medicineId}" duration of ${medication.duration_days} days cannot be shown unambiguously with day markers (max ${MAX_DURATION_DAYS}).`,
        medicine_id: medicineId,
      });
    }
  }

  return errors;
}

/**
 * Generation gate. A plan may only be built from an approved, current
 * prescription whose structured data can be represented unambiguously with
 * pictograms. Anything ambiguous is blocked rather than approximated.
 */
export function evaluatePrescription(
  prescription: PrescriptionInput | null | undefined,
): GateResult {
  const errors: GateError[] = [];

  if (!prescription) {
    return {
      ok: false,
      errors: [{ code: 'prescription-missing', message: 'No prescription was supplied.' }],
    };
  }

  if (!isNonEmptyString(prescription.plan_id)) {
    errors.push({ code: 'plan-id-missing', message: 'The plan has no identifier.' });
  }

  if (!Number.isInteger(prescription.version) || prescription.version < 1) {
    errors.push({
      code: 'version-invalid',
      message: 'The prescription version identifier is missing or invalid.',
    });
  }

  if (prescription.status !== 'approved') {
    errors.push({
      code: 'not-approved',
      message: `The prescription is "${String(prescription.status)}", not approved. A plan cannot be generated.`,
    });
  }

  if (prescription.is_current !== true) {
    errors.push({
      code: 'not-current',
      message: 'The prescription is outdated. Re-approve the current version before generating a plan.',
    });
  }

  if (!Array.isArray(prescription.medications) || prescription.medications.length === 0) {
    errors.push({
      code: 'no-medications',
      message: 'The approved prescription contains no medications.',
    });
  } else if (prescription.medications.length > MAX_MEDICATIONS) {
    errors.push({
      code: 'too-many-medications',
      message: `The prescription has ${prescription.medications.length} medications; at most ${MAX_MEDICATIONS} can be shown clearly on one chart.`,
    });
  } else {
    const seenMedicineIds = new Set<string>();
    prescription.medications.forEach((medication, index) => {
      errors.push(...validateMedication(medication, index, seenMedicineIds));
    });
  }

  return { ok: errors.length === 0, errors };
}
