import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './features/prescription/PrescriptionWorkflow.css';
import VisualMedicationPlan from './features/visual-plan/VisualMedicationPlan';
import { mapPrescriptionRecord } from './features/visual-plan/fromPrescriptionRecord';
import type { PrescriptionRecord } from './features/prescription/types';

const record: PrescriptionRecord = {
  id: 'record-demo',
  status: 'approved',
  extraction_mode: 'demo',
  approved_at: '2026-12-15T10:00:00.000Z',
  warnings: [],
  medicines: [
    {
      medicine_id: 'med-demo-1',
      medicine_name: 'Amoxicillin',
      strength: '500 mg',
      dose_units: 1,
      dose_unit: 'capsule',
      route: 'Oral',
      schedule: [
        { time_of_day: 'morning', exact_time: null, food_relation: 'unknown' },
        { time_of_day: 'evening', exact_time: null, food_relation: 'unknown' },
      ],
      duration_days: 5,
      special_instructions: null,
      confidence: {},
      warnings: [],
      review_required: false,
    },
    {
      medicine_id: 'med-demo-2',
      medicine_name: 'Paracetamol',
      strength: '500 mg',
      dose_units: 1,
      dose_unit: 'tablet',
      route: 'Oral',
      schedule: [
        { time_of_day: 'morning', exact_time: '08:00', food_relation: 'after' },
        { time_of_day: 'bedtime', exact_time: '22:00', food_relation: 'after' },
      ],
      duration_days: 3,
      special_instructions: null,
      confidence: {},
      warnings: [],
      review_required: false,
    },
  ],
};

const root = document.getElementById('root');
if (!root) throw new Error('root missing');

createRoot(root).render(
  <StrictMode>
    <div className="pd-shell">
      <header className="pd-topbar">
        <div className="pd-topbar-inner">
          <div className="pd-brand">
            <div className="pd-brand-icon" aria-hidden="true" />
            <div>
              <h1 className="pd-brand-title">
                PictaDose — Visual Medication Plan Handoff
              </h1>
              <p className="pd-brand-sub">
                Member 4 — text-free visual plan and package labels
              </p>
            </div>
          </div>
        </div>
      </header>
      <main className="pd-main">
        <VisualMedicationPlan
          initialPrescription={mapPrescriptionRecord(record)}
          showHeader={false}
        />
      </main>
    </div>
  </StrictMode>,
);
