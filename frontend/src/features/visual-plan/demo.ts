import type { PrescriptionInput } from './types';

export interface DemoScenario {
  id: string;
  label: string;
  description: string;
  prescription: PrescriptionInput;
}

/**
 * Synthetic demo data only. These are not real prescriptions and the medicine
 * identifiers are internal demo keys, never shown on the patient artwork.
 */
export const demoApproved: PrescriptionInput = {
  plan_id: 'demo-plan-001',
  version: 3,
  status: 'approved',
  is_current: true,
  approved_at: '2026-12-15T09:00:00Z',
  medications: [
    {
      medicine_id: 'med-a',
      dose_units: 1,
      dose_unit: 'capsule',
      schedule: [
        { time_of_day: 'morning', food_relation: 'before' },
        { time_of_day: 'evening', food_relation: 'after' },
      ],
      duration_days: 5,
    },
    {
      medicine_id: 'med-b',
      dose_units: 2,
      dose_unit: 'tablet',
      schedule: [{ time_of_day: 'midday', food_relation: 'with' }],
      duration_days: 3,
    },
  ],
};

const fractionalDose: PrescriptionInput = {
  plan_id: 'demo-plan-fractional',
  version: 1,
  status: 'approved',
  is_current: true,
  medications: [
    {
      medicine_id: 'med-c',
      dose_units: 1.5,
      dose_unit: 'tablet',
      schedule: [{ time_of_day: 'morning', food_relation: 'none' }],
    },
  ],
};

const vagueTiming: PrescriptionInput = {
  plan_id: 'demo-plan-vague',
  version: 1,
  status: 'approved',
  is_current: true,
  medications: [
    {
      medicine_id: 'med-d',
      dose_units: 1,
      dose_unit: 'tablet',
      schedule: [{ time_of_day: 'once_daily', food_relation: 'none' }],
    },
  ],
};

const outdated: PrescriptionInput = {
  plan_id: 'demo-plan-old',
  version: 2,
  status: 'approved',
  is_current: false,
  medications: [
    {
      medicine_id: 'med-e',
      dose_units: 1,
      dose_unit: 'capsule',
      schedule: [{ time_of_day: 'bedtime', food_relation: 'none' }],
    },
  ],
};

const unapproved: PrescriptionInput = {
  plan_id: 'demo-plan-pending',
  version: 1,
  status: 'pending',
  is_current: true,
  medications: [
    {
      medicine_id: 'med-f',
      dose_units: 1,
      dose_unit: 'tablet',
      schedule: [{ time_of_day: 'midday', food_relation: 'after' }],
    },
  ],
};

export const demoScenarios: DemoScenario[] = [
  {
    id: 'approved',
    label: 'Approved & current',
    description: 'Two medicines with safe whole-unit doses and explicit timings.',
    prescription: demoApproved,
  },
  {
    id: 'fractional',
    label: 'Fractional dose (blocked)',
    description: '1.5 tablets cannot be represented with whole-unit pictograms.',
    prescription: fractionalDose,
  },
  {
    id: 'vague',
    label: 'Vague timing (blocked)',
    description: '"Once daily" does not establish a safe visual time of day.',
    prescription: vagueTiming,
  },
  {
    id: 'outdated',
    label: 'Outdated version (blocked)',
    description: 'A superseded prescription must not generate a plan.',
    prescription: outdated,
  },
  {
    id: 'unapproved',
    label: 'Unapproved (blocked)',
    description: 'Pending prescriptions must not generate a plan.',
    prescription: unapproved,
  },
];
