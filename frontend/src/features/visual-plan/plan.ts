import { assignIdentities } from './identity';
import { evaluatePrescription, type GateError } from './safety';
import type {
  DoseUnit,
  FoodRelation,
  PrescriptionInput,
  ResolvedMedication,
  ResolvedPlan,
  ResolvedSchedule,
  TimeOfDay,
} from './types';

export type BuildPlanResult =
  | { ok: true; plan: ResolvedPlan; errors: [] }
  | { ok: false; plan: null; errors: GateError[] };

/**
 * Converts an approved prescription into the deterministic visual model.
 * Clinical meaning is never inferred from medicine names; the function only
 * reshapes verified structured data and assigns matching markers.
 */
export function buildPlan(
  prescription: PrescriptionInput | null | undefined,
): BuildPlanResult {
  const gate = evaluatePrescription(prescription);
  if (!gate.ok || !prescription) {
    return { ok: false, plan: null, errors: gate.errors };
  }

  let identities: ReturnType<typeof assignIdentities>;
  try {
    identities = assignIdentities(
      prescription.plan_id,
      prescription.version,
      prescription.medications.map((medication) => medication.medicine_id),
    );
  } catch (error) {
    return {
      ok: false,
      plan: null,
      errors: [
        {
          code: 'identity-assignment-failed',
          message:
            error instanceof Error
              ? error.message
              : 'Could not assign distinct medicine markers.',
        },
      ],
    };
  }

  const medications: ResolvedMedication[] = prescription.medications.map(
    (medication) => {
      const identity = identities.get(medication.medicine_id);
      if (!identity) {
        throw new Error(
          `No visual identity was assigned to "${medication.medicine_id}".`,
        );
      }

      const schedule: ResolvedSchedule[] = medication.schedule.map((entry) => ({
        time_of_day: entry.time_of_day as TimeOfDay,
        food_relation:
          entry.food_relation === 'unknown'
            ? 'none'
            : (entry.food_relation as FoodRelation),
      }));

      const resolved: ResolvedMedication = {
        medicine_id: medication.medicine_id,
        identity,
        dose_units: medication.dose_units,
        dose_unit: medication.dose_unit as DoseUnit,
        schedule,
      };

      if (typeof medication.duration_days === 'number') {
        resolved.duration_days = medication.duration_days;
      }

      return resolved;
    },
  );

  const hasFood = medications.some((medication) =>
    medication.schedule.some((entry) => entry.food_relation !== 'none'),
  );
  const hasDuration = medications.some(
    (medication) => typeof medication.duration_days === 'number',
  );
  const maxDoseUnits = medications.reduce(
    (max, medication) => Math.max(max, medication.dose_units),
    1,
  );

  return {
    ok: true,
    plan: {
      plan_id: prescription.plan_id,
      version: prescription.version,
      medications,
      hasFood,
      hasDuration,
      maxDoseUnits,
    },
    errors: [],
  };
}
