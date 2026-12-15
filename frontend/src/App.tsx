import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  FlaskConical,
  Layers,
  Pill,
  UserCheck,
} from "lucide-react";
import { AuthAccess } from "./features/auth/AuthAccess";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider";
import { PatientPortal } from "./features/patient-portal/PatientPortal";
import { PatientIndependentUse } from "./features/patient-guide/PatientIndependentUse";
import { PrescriptionWorkflow } from "./features/prescription/PrescriptionWorkflow";
import type { PrescriptionRecord } from "./features/prescription/types";
import VisualMedicationPlan from "./features/visual-plan/VisualMedicationPlan";
import { mapPrescriptionRecord } from "./features/visual-plan/fromPrescriptionRecord";
import { buildPlan } from "./features/visual-plan/plan";

type WorkspaceRoute =
  | "patient_home"
  | "staff"
  | "visual_plan"
  | "patient_guide";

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

function AppContent() {
  const { user } = useAuth();
  const [approvedForPlan, setApprovedForPlan] =
    useState<PrescriptionRecord | null>(null);
  const [route, setRoute] = useState<WorkspaceRoute>("patient_home");

  useEffect(() => {
    if (user && route === "patient_home") {
      setRoute("staff");
    } else if (!user && route === "staff") {
      setRoute("patient_home");
    }
  }, [user, route]);

  const activePatientRecord = approvedForPlan ?? SYNTHETIC_DEMO_APPROVED_PLAN;
  const member4Resolved = (() => {
    const built = buildPlan(mapPrescriptionRecord(activePatientRecord));
    return built.ok ? { resolvedPlan: built.plan } : undefined;
  })();

  return (
    <>
      <header
        style={{
          backgroundColor: "#0c2236",
          color: "#e2e8f0",
          padding: "0.6rem 1rem",
          borderBottom: "1px solid #1e4669",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          fontSize: "0.88rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              fontWeight: 700,
              fontSize: "0.98rem",
              marginRight: "0.35rem",
            }}
          >
            <Pill size={18} color="#38bdf8" aria-hidden="true" />
            PictaDose
          </span>

          <button
            type="button"
            className={`pd-btn pd-btn--sm ${
              route === "patient_home" ? "pd-btn--primary" : "pd-btn--outline"
            }`}
            onClick={() => setRoute("patient_home")}
          >
            My Medicines
          </button>

          {user && (
            <button
              type="button"
              className={`pd-btn pd-btn--sm ${
                route === "staff" ? "pd-btn--primary" : "pd-btn--outline"
              }`}
              onClick={() => setRoute("staff")}
            >
              <ClipboardList size={14} aria-hidden="true" />
              Staff Upload &amp; Review
            </button>
          )}

          {approvedForPlan && (
            <button
              type="button"
              className="pd-btn pd-btn--outline pd-btn--sm"
              onClick={() => setRoute("visual_plan")}
            >
              <Layers size={14} aria-hidden="true" />
              Visual Plan
            </button>
          )}
        </div>

        <div style={{ marginLeft: "auto" }}>
          <AuthAccess
            hint={!user ? "Pharmacist / Caregiver:" : undefined}
          />
        </div>
      </header>

      {route === "patient_home" && (
        <PatientPortal onOpenTeachBack={() => setRoute("patient_guide")} />
      )}

      {/* Keep PrescriptionWorkflow mounted when signed in so draft state is preserved */}
      {user && (
        <div style={{ display: route === "staff" ? "block" : "none" }}>
          <PrescriptionWorkflow
            onOpenVisualPlan={(approvedRecord) => {
              setApprovedForPlan(approvedRecord);
              setRoute("visual_plan");
            }}
          />
        </div>
      )}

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
            onBackToStaff={() => setRoute(user ? "staff" : "patient_home")}
            onBackToVisualPlan={
              approvedForPlan ? () => setRoute("visual_plan") : undefined
            }
          />
        </>
      )}
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
