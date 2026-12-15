import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FlaskConical,
  HeartHandshake,
  Home,
  Layers,
  LogIn,
  LogOut,
  Pill,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { StaffAuthModal } from "./features/auth/StaffAuthModal";
import {
  LanguageProvider,
  NavbarLanguageControl,
  useLanguage,
} from "./features/i18n";
import { PatientIndependentUse } from "./features/patient-guide/PatientIndependentUse";
import { PatientStartingView } from "./features/patient-portal/PatientStartingView";
import { PrescriptionWorkflow } from "./features/prescription/PrescriptionWorkflow";
import {
  checkBackendHealth,
  clearAuthSession,
  fetchCurrentUser,
  getStoredUser,
} from "./features/prescription/api";
import type {
  PrescriptionRecord,
  StaffRole,
  UserPublic,
} from "./features/prescription/types";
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

function AppShell() {
  const { t } = useLanguage();
  const [route, setRoute] = useState<WorkspaceRoute>("patient_home");
  const [approvedForPlan, setApprovedForPlan] =
    useState<PrescriptionRecord | null>(null);
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(() =>
    getStoredUser()
  );
  const [useLocalDemo, setUseLocalDemo] = useState<boolean>(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "signup">(
    "login"
  );
  const [authModalRole, setAuthModalRole] = useState<StaffRole>("pharmacist");

  useEffect(() => {
    void (async () => {
      const health = await checkBackendHealth();
      if (!health.online) {
        setUseLocalDemo(true);
      } else {
        setUseLocalDemo(false);
        const verifiedUser = await fetchCurrentUser();
        setCurrentUser(verifiedUser);
      }
    })();
  }, []);

  const openAuthModal = useCallback(
    (mode: "login" | "signup", role: StaffRole = "pharmacist") => {
      setAuthModalMode(mode);
      setAuthModalRole(role);
      setAuthModalOpen(true);
    },
    []
  );

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setCurrentUser(null);
    if (route === "staff") {
      setRoute("patient_home");
    }
  }, [route]);

  const activePatientRecord = approvedForPlan ?? SYNTHETIC_DEMO_APPROVED_PLAN;
  const member4Resolved = (() => {
    const built = buildPlan(mapPrescriptionRecord(activePatientRecord));
    return built.ok ? { resolvedPlan: built.plan } : undefined;
  })();

  return (
    <div className="pd-shell">
      {/* Persistent mobile-friendly header: direct entry + top-right Pharmacist/Caregiver Login & Sign Up */}
      <header className="app-nav">
        <div className="app-nav-inner">
          <button
            type="button"
            className="app-nav-brand"
            onClick={() => setRoute("patient_home")}
          >
            <span className="app-nav-logo" aria-hidden="true">
              <Pill size={19} />
            </span>
            <span>
              <span className="app-nav-title">{t.common.appName}</span>
              <span className="app-nav-sub">{t.nav.brandSub}</span>
            </span>
          </button>

          <div className="app-nav-right">
            <NavbarLanguageControl />

            <button
              type="button"
              className={`app-nav-btn ${
                route === "patient_home" ? "app-nav-btn--active" : ""
              }`}
              onClick={() => setRoute("patient_home")}
            >
              <Home size={15} aria-hidden="true" />
              {t.nav.patientMedicines}
            </button>

            {currentUser ? (
              <>
                <button
                  type="button"
                  className={`app-nav-btn ${
                    route === "staff" ? "app-nav-btn--active" : ""
                  }`}
                  onClick={() => setRoute("staff")}
                >
                  <ShieldCheck size={15} aria-hidden="true" />
                  {t.nav.staffPortal}
                </button>
                <span
                  className={`pd-role-pill ${
                    currentUser.role === "caregiver"
                      ? "pd-role-pill--caregiver"
                      : ""
                  }`}
                >
                  {currentUser.role === "pharmacist" ? (
                    <ShieldCheck size={13} aria-hidden="true" />
                  ) : (
                    <HeartHandshake size={13} aria-hidden="true" />
                  )}
                  {currentUser.name} (
                  {currentUser.role === "pharmacist"
                    ? t.common.pharmacist
                    : t.common.caregiver}
                  )
                </span>
                <button
                  type="button"
                  className="app-nav-btn"
                  onClick={handleLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  {t.nav.logOut}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="app-nav-btn"
                  onClick={() => openAuthModal("signup", "caregiver")}
                >
                  <UserPlus size={15} aria-hidden="true" />
                  {t.nav.signUp}
                </button>
                <button
                  type="button"
                  className="app-nav-btn app-nav-btn--primary"
                  onClick={() => openAuthModal("login", "pharmacist")}
                >
                  <LogIn size={15} aria-hidden="true" />
                  {t.nav.staffLogin}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {route === "patient_home" && (
        <PatientStartingView
          currentUser={currentUser}
          useLocalDemo={useLocalDemo}
          onOpenAuth={(mode, role) => openAuthModal(mode, role)}
          onOpenStaffPortal={() => setRoute("staff")}
          onOpenVisualGuideForPatient={(record) => {
            setApprovedForPlan(record);
            setRoute("patient_guide");
          }}
        />
      )}

      {/* Keep PrescriptionWorkflow mounted so staff draft/approval state is preserved across views */}
      <div style={{ display: route === "staff" ? "block" : "none" }}>
        <PrescriptionWorkflow
          currentUser={currentUser}
          useLocalDemo={useLocalDemo}
          onLocalDemoChange={setUseLocalDemo}
          onRequireAuth={() => openAuthModal("login", "pharmacist")}
          onAuthExpired={() => {
            clearAuthSession();
            setCurrentUser(null);
            openAuthModal("login", "pharmacist");
          }}
          onOpenVisualPlan={(approvedRecord) => {
            setApprovedForPlan(approvedRecord);
            setRoute("visual_plan");
          }}
        />
      </div>

      {route === "visual_plan" && approvedForPlan && (
        <div>
          <div className="pd-main" style={{ paddingBottom: 0 }}>
            <div className="pd-card" style={{ padding: "0.85rem 1rem" }}>
              <div className="pd-btn-row">
                <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                  <Layers size={18} color="#0D9488" aria-hidden="true" />
                  <strong>{t.nav.visualPlanBarTitle}</strong>
                </div>
                <div className="pd-btn-group">
                  <button
                    type="button"
                    className="pd-btn pd-btn--primary pd-btn--sm"
                    onClick={() => setRoute("patient_guide")}
                  >
                    <UserCheck size={15} aria-hidden="true" />
                    {t.nav.independentUseCheck}
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="pd-btn pd-btn--outline pd-btn--sm"
                    onClick={() => setRoute("staff")}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    {t.nav.backToStaffPortal}
                  </button>
                </div>
              </div>
            </div>
          </div>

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
                <strong>{t.nav.syntheticDemoTitle}</strong> {t.nav.syntheticDemoDesc}
              </span>
            </div>
          )}
          <PatientIndependentUse
            prescription={activePatientRecord}
            visualPlan={member4Resolved}
            onBackToStaff={() =>
              setRoute(currentUser ? "staff" : "patient_home")
            }
            onBackToVisualPlan={
              approvedForPlan ? () => setRoute("visual_plan") : undefined
            }
          />
        </>
      )}

      <StaffAuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        initialRole={authModalRole}
        useLocalDemo={useLocalDemo}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setRoute("staff");
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}

export default App;
