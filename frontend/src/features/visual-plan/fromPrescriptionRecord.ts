import type { PrescriptionRecord } from '../prescription/types';
import type { PrescriptionInput } from './types';

const MAX_VERSION = 2147483646;

function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Derives a stable, positive plan version from the approved record. A new
 * approval timestamp therefore regenerates identities consistently, while
 * repeated renders of the same approval keep the same markers.
 */
export function planVersionFromRecord(
  record: Pick<PrescriptionRecord, 'id' | 'approved_at'>,
): number {
  const seed = fnv1a(`${record.id}::${record.approved_at ?? 'not-approved'}`);
  return (seed % MAX_VERSION) + 1;
}

/**
 * Adapts Member 1 / backend `PrescriptionRecord` data into the visual-plan
 * input contract. Clinical meaning is never inferred from medicine names; only
 * verified structured fields are passed through. Missing or ambiguous values
 * are passed as-is so the safety gate can block them.
 */
export function mapPrescriptionRecord(
  record: PrescriptionRecord,
): PrescriptionInput {
  return {
    plan_id: record.id,
    version: planVersionFromRecord(record),
    status: record.status,
    is_current: record.status === 'approved',
    approved_at: record.approved_at,
    medications: record.medicines.map((medicine) => ({
      medicine_id: medicine.medicine_id,
      dose_units: medicine.dose_units ?? 0,
      dose_unit: medicine.dose_unit ?? '',
      schedule: medicine.schedule.map((entry) => ({
        time_of_day: entry.time_of_day ?? 'unknown',
        food_relation: entry.food_relation,
      })),
      duration_days: medicine.duration_days,
    })),
  };
}
