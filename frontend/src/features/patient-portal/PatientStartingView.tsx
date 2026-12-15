import React, { useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  Eye,
  HeartHandshake,
  Loader2,
  LogIn,
  Moon,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  Square,
  Sun,
  Sunrise,
  Sunset,
  UserPlus,
  Utensils,
  Volume2,
} from "lucide-react";
import {
  InlineLanguageSelector,
  useLanguage,
  type AppTranslations,
} from "../i18n";
import {
  buildApprovedMedicationSpeechText,
  buildApprovedPlanSpeechText,
  type VoicePlaybackStatus,
} from "../patient-guide/voiceSupport";
import { fetchPatientMedicines } from "../prescription/api";
import type {
  DoseUnit,
  FoodRelation,
  PatientPlanResponse,
  PatientPrescription,
  PrescriptionRecord,
  StaffRole,
  TimeOfDay,
  UserPublic,
} from "../prescription/types";
import { PatientAudioBar, type PatientAudioTrack } from "./PatientAudioBar";
import "./PatientStartingView.css";

interface PatientStartingViewProps {
  currentUser: UserPublic | null;
  useLocalDemo: boolean;
  onOpenAuth: (mode: "login" | "signup", role?: StaffRole) => void;
  onOpenStaffPortal: () => void;
  onOpenVisualGuideForPatient: (record: PrescriptionRecord) => void;
}

function renderTimeIcon(timeOfDay: TimeOfDay | null) {
  switch (timeOfDay) {
    case "morning":
      return <Sunrise size={18} color="#D97706" aria-hidden="true" />;
    case "midday":
      return <Sun size={18} color="#EA580C" aria-hidden="true" />;
    case "evening":
      return <Sunset size={18} color="#7C3AED" aria-hidden="true" />;
    case "bedtime":
      return <Moon size={18} color="#1E40AF" aria-hidden="true" />;
    default:
      return <CalendarClock size={18} color="#486581" aria-hidden="true" />;
  }
}

function formatTimeLabel(
  timeOfDay: TimeOfDay | null,
  t: AppTranslations
): string {
  switch (timeOfDay) {
    case "morning":
      return t.common.morning;
    case "midday":
      return t.common.midday;
    case "evening":
      return t.common.evening;
    case "bedtime":
      return t.common.bedtime;
    default:
      return t.common.timeUnstated;
  }
}

function formatFoodLabel(food: FoodRelation, t: AppTranslations): string {
  switch (food) {
    case "before":
      return t.common.beforeFood;
    case "with":
      return t.common.withFood;
    case "after":
      return t.common.afterFood;
    case "none":
      return t.common.anytimeFood;
    default:
      return t.common.checkFoodTiming;
  }
}

function formatUnitLabel(
  units: number,
  unit: DoseUnit,
  t: AppTranslations
): string {
  if (unit === "capsule") {
    return units === 1 ? t.common.capsuleSingular : t.common.capsulePlural;
  }
  return units === 1 ? t.common.tabletSingular : t.common.tabletPlural;
}

function toPrescriptionRecord(
  rx: PatientPrescription,
  patientPhone: string,
  patientName: string | null
): PrescriptionRecord {
  return {
    id: rx.prescription_id,
    status: "approved",
    extraction_mode: null,
    patient_phone: patientPhone,
    patient_name: patientName,
    approved_by: rx.approved_by,
    approved_at: rx.approved_at,
    warnings: [],
    medicines: rx.medicines.map((m) => ({
      medicine_id: m.medicine_id,
      medicine_name: m.medicine_name,
      strength: m.strength,
      dose_units: m.dose_units,
      dose_unit: m.dose_unit,
      route: "Oral",
      schedule: m.schedule,
      duration_days: m.duration_days,
      special_instructions: m.special_instructions,
      confidence: {},
      warnings: [],
      review_required: false,
    })),
  };
}

export const PatientStartingView: React.FC<PatientStartingViewProps> = ({
  currentUser,
  useLocalDemo,
  onOpenAuth,
  onOpenStaffPortal,
  onOpenVisualGuideForPatient,
}) => {
  const { t, voiceLanguage } = useLanguage();
  const [phoneInput, setPhoneInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PatientPlanResponse | null>(null);
  const [activeTrack, setActiveTrack] = useState<PatientAudioTrack | null>(null);
  const [audioStatus, setAudioStatus] = useState<VoicePlaybackStatus>("idle");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = phoneInput.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setError(t.patientHome.phoneValidationError);
      return;
    }

    setIsLoading(true);
    try {
      const data = await fetchPatientMedicines(digits, useLocalDemo);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.patientHome.loadError
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTrack = (track: PatientAudioTrack) => {
    if (activeTrack?.id === track.id && audioStatus === "playing") {
      setActiveTrack(null);
      return;
    }
    setActiveTrack(track);
  };

  return (
    <main className="pt-home">
      {/* Direct-entry hero — NO login required */}
      <section className="pt-hero" aria-labelledby="patient-lookup-heading">
        <div>
          <h2 id="patient-lookup-heading" className="pt-hero-title">
            {t.patientHome.heroTitle}
          </h2>
          <p className="pt-hero-sub">{t.patientHome.heroSub}</p>
        </div>

        <form className="pt-lookup-form" onSubmit={handleSearch}>
          <label htmlFor="patient-phone-lookup" className="pd-file-input">
            {t.patientHome.phoneLabel}
          </label>
          <input
            id="patient-phone-lookup"
            type="tel"
            inputMode="numeric"
            className="pt-phone-input"
            placeholder={t.patientHome.phonePlaceholder}
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            autoComplete="tel"
          />
          <button
            type="submit"
            className="pd-btn pd-btn--primary pt-lookup-btn"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="pd-spin" aria-hidden="true" />
                {t.patientHome.checking}
              </>
            ) : (
              <>
                <Search size={18} aria-hidden="true" />
                {t.patientHome.viewMyMedicines}
              </>
            )}
          </button>
        </form>

        {useLocalDemo && (
          <div style={{ fontSize: "0.82rem", color: "#fde68a" }}>
            {t.patientHome.localDemoPrefix} {t.patientHome.localDemoOr}
          </div>
        )}
      </section>

      {/* Instant Prototype Language Switcher (English / தமிழ் / हिन्दी) */}
      <InlineLanguageSelector />

      {/* New User Sign Up & Existing Account Login banner */}
      <section className="pt-staff-cta-card" aria-label="Staff access">
        {currentUser ? (
          <>
            <div className="pt-staff-cta-text">
              <strong>
                {t.patientHome.signedInAs} {currentUser.name} (
                {currentUser.role === "pharmacist"
                  ? t.common.pharmacist
                  : t.common.caregiver}
                )
              </strong>
              <span className="pd-muted">
                {currentUser.role === "pharmacist"
                  ? t.patientHome.pharmacistDesc
                  : t.patientHome.caregiverDesc}
              </span>
            </div>
            <div className="pt-staff-cta-actions">
              <button
                type="button"
                className="pd-btn pd-btn--navy"
                onClick={onOpenStaffPortal}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                {t.patientHome.openStaffPortal}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="pt-staff-cta-text">
              <strong>{t.patientHome.staffQuestionTitle}</strong>
              <span className="pd-muted">{t.patientHome.staffQuestionDesc}</span>
            </div>
            <div className="pt-staff-cta-actions">
              <button
                type="button"
                className="pd-btn pd-btn--outline"
                onClick={() => onOpenAuth("signup", "caregiver")}
              >
                <UserPlus size={16} aria-hidden="true" />
                {t.patientHome.signUpNewUser}
              </button>
              <button
                type="button"
                className="pd-btn pd-btn--navy"
                onClick={() => onOpenAuth("login")}
              >
                <LogIn size={16} aria-hidden="true" />
                {t.patientHome.loginStaff}
              </button>
            </div>
          </>
        )}
      </section>

      {error && (
        <div className="pd-alert pd-alert--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* Results for entered phone number */}
      {result && (
        <section aria-live="polite">
          {result.prescriptions.length === 0 ? (
            <div className="pd-card pd-empty-state">
              <Phone size={28} color="#486581" aria-hidden="true" />
              <strong>
                {t.patientHome.noPlansTitlePrefix} {result.patient_phone}
              </strong>
              <span className="pd-muted">{t.patientHome.noPlansHint}</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="pd-alert pd-alert--success">
                <BadgeCheck size={19} aria-hidden="true" />
                <div>
                  {t.patientHome.showingPrefix}{" "}
                  <strong>
                    {result.prescriptions.length}{" "}
                    {result.prescriptions.length === 1
                      ? t.patientHome.approvedPlanSingular
                      : t.patientHome.approvedPlanPlural}
                  </strong>{" "}
                  {t.patientHome.showingFor}{" "}
                  {result.patient_name
                    ? `${result.patient_name} (${result.patient_phone})`
                    : result.patient_phone}
                  .
                </div>
              </div>

              {result.prescriptions.map((rx) => {
                const fullRecord = toPrescriptionRecord(
                  rx,
                  result.patient_phone,
                  result.patient_name
                );
                const allSpeechText = buildApprovedPlanSpeechText(
                  fullRecord,
                  voiceLanguage
                );
                const allTrackId = `rx-all-${rx.prescription_id}`;
                const allPlaying =
                  activeTrack?.id === allTrackId && audioStatus === "playing";

                return (
                  <article key={rx.prescription_id} className="pt-rx-card">
                    <div className="pt-rx-header">
                      <div>
                        <strong style={{ color: "#12304A", fontSize: "1rem" }}>
                          {t.patientHome.approvedMedicinePlan}
                        </strong>
                        <div className="pd-muted">
                          {rx.approved_by
                            ? `${t.patientHome.approvedByPrefix} ${rx.approved_by}`
                            : t.patientHome.pharmacistApproved}
                          {rx.approved_at
                            ? ` • ${new Date(rx.approved_at).toLocaleString()}`
                            : ""}
                        </div>
                      </div>
                      <div className="pt-rx-actions">
                        {allSpeechText && (
                          <button
                            type="button"
                            className="pd-btn pd-btn--primary pd-btn--sm"
                            onClick={() =>
                              toggleTrack({
                                id: allTrackId,
                                title: t.patientHome.approvedMedicinePlan,
                                text: allSpeechText,
                              })
                            }
                          >
                            {allPlaying ? (
                              <Square size={14} aria-hidden="true" />
                            ) : (
                              <Volume2 size={15} aria-hidden="true" />
                            )}
                            {allPlaying
                              ? t.common.stop
                              : t.common.listenAll}
                          </button>
                        )}
                        <button
                          type="button"
                          className="pd-btn pd-btn--outline pd-btn--sm"
                          onClick={() => onOpenVisualGuideForPatient(fullRecord)}
                        >
                          <Eye size={15} aria-hidden="true" />
                          {t.patientHome.openVisualPlan}
                        </button>
                      </div>
                    </div>

                    <div className="pt-med-list">
                      {fullRecord.medicines.map((med) => {
                        const medSpeechText = buildApprovedMedicationSpeechText(
                          med,
                          voiceLanguage
                        );
                        const medTrackId = `med-${rx.prescription_id}-${med.medicine_id}`;
                        const medPlaying =
                          activeTrack?.id === medTrackId &&
                          audioStatus === "playing";

                        return (
                          <div key={med.medicine_id} className="pt-med-item">
                            <div className="pt-med-top">
                              <div>
                                <h3 className="pt-med-name">
                                  {med.medicine_name}
                                </h3>
                                {med.strength && (
                                  <span className="pd-muted">{med.strength}</span>
                                )}
                              </div>
                              {med.dose_units && med.dose_unit && (
                                <span className="pt-dose-pill">
                                  <Pill size={14} aria-hidden="true" />
                                  {med.dose_units}{" "}
                                  {formatUnitLabel(
                                    med.dose_units,
                                    med.dose_unit,
                                    t
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="pt-slots">
                              {med.schedule.map((slot, sIdx) => (
                                <div key={sIdx} className="pt-slot">
                                  <span className="pt-slot-time">
                                    {renderTimeIcon(slot.time_of_day)}
                                    <span>
                                      {formatTimeLabel(slot.time_of_day, t)}
                                      {slot.exact_time
                                        ? ` (${slot.exact_time})`
                                        : ""}
                                    </span>
                                  </span>
                                  <span className="pt-slot-food">
                                    <Utensils
                                      size={12}
                                      style={{
                                        verticalAlign: "-2px",
                                        marginRight: "4px",
                                      }}
                                      aria-hidden="true"
                                    />
                                    {formatFoodLabel(slot.food_relation, t)}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {(med.duration_days || med.special_instructions) && (
                              <div className="pt-med-footer">
                                {med.duration_days && (
                                  <span>
                                    <strong>{t.patientHome.durationLabel}</strong>{" "}
                                    {med.duration_days}{" "}
                                    {med.duration_days === 1
                                      ? t.common.daySingular
                                      : t.common.dayPlural}
                                  </span>
                                )}
                                {med.special_instructions && (
                                  <span>
                                    <strong>{t.patientHome.noteLabel}</strong>{" "}
                                    {med.special_instructions}
                                  </span>
                                )}
                              </div>
                            )}

                            {medSpeechText && (
                              <button
                                type="button"
                                className={`pt-listen-btn ${
                                  medPlaying ? "pt-listen-btn--active" : ""
                                }`}
                                onClick={() =>
                                  toggleTrack({
                                    id: medTrackId,
                                    title: `${med.medicine_name}${
                                      med.strength ? ` (${med.strength})` : ""
                                    }`,
                                    text: medSpeechText,
                                  })
                                }
                              >
                                {medPlaying ? (
                                  <Square size={15} aria-hidden="true" />
                                ) : (
                                  <Volume2 size={17} aria-hidden="true" />
                                )}
                                {medPlaying ? t.common.stop : t.common.listen}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}

              <p
                className="pd-muted"
                style={{ textAlign: "center", fontSize: "0.82rem", margin: 0 }}
              >
                {t.patientHome.listenDisclaimer}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Role Summary Footer for Mobile Clarity */}
      <section className="pd-card" aria-label="How roles work">
        <div className="pd-form-grid">
          <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
            <HeartHandshake size={20} color="#12304A" aria-hidden="true" />
            <div style={{ fontSize: "0.86rem" }}>
              <strong style={{ color: "#12304A" }}>
                {t.patientHome.caregiverRoleTitle}
              </strong>
              <p className="pd-muted" style={{ marginTop: "0.2rem" }}>
                {t.patientHome.caregiverRoleDesc}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
            <ShieldCheck size={20} color="#0D9488" aria-hidden="true" />
            <div style={{ fontSize: "0.86rem" }}>
              <strong style={{ color: "#12304A" }}>
                {t.patientHome.pharmacistRoleTitle}
              </strong>
              <p className="pd-muted" style={{ marginTop: "0.2rem" }}>
                {t.patientHome.pharmacistRoleDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {activeTrack && <div style={{ height: "5.5rem" }} aria-hidden="true" />}

      <PatientAudioBar
        track={activeTrack}
        onClose={() => {
          setActiveTrack(null);
          setAudioStatus("idle");
        }}
        onStatusChange={setAudioStatus}
      />
    </main>
  );
};

export default PatientStartingView;
