import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FlaskConical,
  Layers,
  UserCheck,
} from "lucide-react";
import { PatientIndependentUse } from "./features/patient-guide/PatientIndependentUse";
import { PrescriptionWorkflow } from "./features/prescription/PrescriptionWorkflow";
import type { PrescriptionRecord } from "./features/prescription/types";
import VisualMedicationPlan from "./features/visual-plan/VisualMedicationPlan";
import { mapPrescriptionRecord } from "./features/visual-plan/fromPrescriptionRecord";
import { buildPlan } from "./features/visual-plan/plan";

type WorkspaceRoute = "staff" | "visual_plan" | "patient_guide";

const SYNTHETIC_DEMO_APPROVED_PLAN: PrescriptionRecord = {
  id: "rx-demo-approved-sample",
  status: "approved",
  extraction_mode: "demo",
  warnings: [
    "Synthetic approved demo prescription for Member 5 independent-use testing (no real patient data).",
  ],
  approved_at: "2026-12-15T10:00:00.000Z",
  medicines: [
    {
      medicine_id: "med-demo-1",
      medicine_name: "Amoxicillin",
      strength: "500 mg",
      dose_units: 1,
      dose_unit: "capsule",
      route: "Oral",
      schedule: [
        {
          time_of_day: "morning",
          exact_time: null,
          food_relation: "unknown",
        },
        {
          time_of_day: "evening",
          exact_time: null,
          food_relation: "unknown",
        },
      ],
      duration_days: 5,
      special_instructions: null,
      confidence: {},
      warnings: [],
      review_required: false,
    },
    {
      medicine_id: "med-demo-2",
      medicine_name: "Paracetamol",
      strength: "500 mg",
      dose_units: 1,
      dose_unit: "tablet",
      route: "Oral",
      schedule: [
        {
          time_of_day: "morning",
          exact_time: "08:00",
          food_relation: "after",
        },
        {
          time_of_day: "bedtime",
          exact_time: "22:00",
          food_relation: "after",
        },
      ],
      duration_days: 3,
      special_instructions: "Take with a full glass of water",
      confidence: {},
      warnings: [],
      review_required: false,
    },
  ],
};

export function App() {
  const [approvedForPlan, setApprovedForPlan] =
    useState<PrescriptionRecord | null>(null);
  const [route, setRoute] = useState<WorkspaceRoute>("staff");

  const activePatientRecord = approvedForPlan ?? SYNTHETIC_DEMO_APPROVED_PLAN;
  const member4Resolved = (() => {
    const built = buildPlan(mapPrescriptionRecord(activePatientRecord));
    return built.ok ? { resolvedPlan: built.plan } : undefined;
  })();

  return (
    <>
      {route === "staff" && (
        <div
          style={{
            backgroundColor: "#0c2236",
            color: "#e2e8f0",
            padding: "0.45rem 1.5rem",
            borderBottom: "1px solid #1e4669",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            fontSize: "0.84rem",
          }}
        >
          <span>
            <strong>PictaDose Workspace:</strong> Staff Prescription Workflow
            (Member 1)
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {approvedForPlan && (
              <button
                type="button"
                className="pd-btn pd-btn--outline pd-btn--sm"
                onClick={() => setRoute("visual_plan")}
              >
                <Layers size={14} aria-hidden="true" />
                Visual Plan ({approvedForPlan.id})
              </button>
            )}
            <button
              type="button"
              className="pd-btn pd-btn--primary pd-btn--sm"
              onClick={() => setRoute("patient_guide")}
            >
              <UserCheck size={14} aria-hidden="true" />
              {approvedForPlan
                ? "Open Patient Independent-Use Check (Member 5)"
                : "Preview Patient Independent-Use Demo (Member 5)"}
            </button>
          </div>
        </div>
      )}

      {/* Keep PrescriptionWorkflow mounted so staff draft/approval state is preserved across views */}
      <div style={{ display: route === "staff" ? "block" : "none" }}>
        <PrescriptionWorkflow
          onOpenVisualPlan={(approvedRecord) => {
            setApprovedForPlan(approvedRecord);
            setRoute("visual_plan");
          }}
        />
      </div>

      {route === "visual_plan" && approvedForPlan && (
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
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="pd-btn pd-btn--primary pd-btn--sm"
                  onClick={() => setRoute("patient_guide")}
                >
                  <UserCheck size={15} aria-hidden="true" />
                  Launch Independent-Use Check (Member 5)
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pd-btn pd-btn--outline pd-btn--sm"
                  onClick={() => setRoute("staff")}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to Staff Prescription Workflow
                </button>
              </div>
            </div>
          </header>

          <main className="pd-main">
            <VisualMedicationPlan
              key={`${approvedForPlan.id}-${approvedForPlan.approved_at ?? "no-approval"}`}
              initialPrescription={mapPrescriptionRecord(approvedForPlan)}
              showHeader={false}
            />
          </main>
        </div>
      )}

      {route === "patient_guide" && (
        <>
          {!approvedForPlan && (
            <div
              style={{
                backgroundColor: "#fffbeb",
                color: "#92400e",
                borderBottom: "1px solid #fcd34d",
                padding: "0.45rem 1.4rem",
                fontSize: "0.84rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <FlaskConical size={15} aria-hidden="true" />
              <span>
                <strong>Synthetic Demo Approved Plan Active:</strong> Running
                Member 5 demonstration with a synthetic 2-medicine approved plan
                (no real patient data). Approve a prescription in Member 1 to
                test with your own record.
              </span>
            </div>
          )}
          <PatientIndependentUse
            prescription={activePatientRecord}
            visualPlan={member4Resolved}
            onBackToStaff={() => setRoute("staff")}
            onBackToVisualPlan={
              approvedForPlan ? () => setRoute("visual_plan") : undefined
            }
          />
        </>
      )}
    </>
  );
}

export default App;
