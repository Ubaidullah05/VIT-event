import { useState } from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { PrescriptionWorkflow } from "./features/prescription/PrescriptionWorkflow";
import type { PrescriptionRecord } from "./features/prescription/types";
import VisualMedicationPlan from "./features/visual-plan/VisualMedicationPlan";
import { mapPrescriptionRecord } from "./features/visual-plan/fromPrescriptionRecord";

export function App() {
  const [approvedForPlan, setApprovedForPlan] =
    useState<PrescriptionRecord | null>(null);

  if (approvedForPlan) {
    const planInput = mapPrescriptionRecord(approvedForPlan);

    return (
      <div className="pd-shell">
        <header className="pd-topbar">
          <div className="pd-topbar-inner">
            <div className="pd-brand">
              <div className="pd-brand-icon" aria-hidden="true">
                <Layers size={20} />
              </div>
              <div>
                <h1 className="pd-brand-title">
                  PictaDose — Visual Medication Plan Handoff
                </h1>
                <p className="pd-brand-sub">
                  Member 4 — text-free visual plan and package labels
                </p>
              </div>
            </div>
            <button
              type="button"
              className="pd-btn pd-btn--outline pd-btn--sm"
              onClick={() => setApprovedForPlan(null)}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Back to Staff Prescription Workflow
            </button>
          </div>
        </header>

        <main className="pd-main">
          <VisualMedicationPlan
            key={`${approvedForPlan.id}-${approvedForPlan.approved_at ?? "no-approval"}`}
            initialPrescription={planInput}
            showHeader={false}
          />
        </main>
      </div>
    );
  }

  return (
    <PrescriptionWorkflow
      onOpenVisualPlan={(approvedRecord) => setApprovedForPlan(approvedRecord)}
    />
  );
}

export default App;
