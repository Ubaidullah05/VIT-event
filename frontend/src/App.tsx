import { useState } from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { PrescriptionWorkflow } from "./features/prescription/PrescriptionWorkflow";
import type { PrescriptionRecord } from "./features/prescription/types";

export function App() {
  const [approvedForPlan, setApprovedForPlan] =
    useState<PrescriptionRecord | null>(null);

  if (approvedForPlan) {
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
                  Route target for Member 4 (VisualMedicationPlan.tsx)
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
          <section className="pd-card">
            <div className="pd-card-header">
              <h2 className="pd-card-title">
                Approved Prescription Ready: {approvedForPlan.id}
              </h2>
            </div>
            <p className="pd-muted" style={{ marginBottom: "0.75rem" }}>
              This route receives the backend-approved{" "}
              <code>PrescriptionRecord</code> ({approvedForPlan.medicines.length}{" "}
              {approvedForPlan.medicines.length === 1
                ? "medicine"
                : "medicines"}
              ) and hands off to Member 4&apos;s{" "}
              <code>VisualMedicationPlan.tsx</code> to render the completely
              text-free and number-free patient plan and package labels.
            </p>
            <div className="pd-alert pd-alert--info">
              <div>
                <strong>Handoff Contract Confirmed:</strong> Status is{" "}
                <code>{approvedForPlan.status}</code>, approved at{" "}
                <code>{approvedForPlan.approved_at}</code>, extraction mode{" "}
                <code>{approvedForPlan.extraction_mode}</code>.
              </div>
            </div>
          </section>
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
