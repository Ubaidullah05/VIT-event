import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Moon,
  Phone,
  Pill,
  Search,
  Sun,
  Sunrise,
  Sunset,
  UserCheck,
} from "lucide-react";
import { isValidPhone, normalizePhone } from "../auth/authClient";
import "./PatientPortal.css";

interface PatientMedicineSlot {
  time_of_day: "morning" | "midday" | "evening" | "bedtime" | null;
  exact_time: string | null;
  food_relation: "before" | "with" | "after" | "none" | "unknown";
}

interface PatientMedicine {
  medicine_id: string;
  medicine_name: string;
  strength: string | null;
  dose_units: number | null;
  dose_unit: "tablet" | "capsule" | null;
  schedule: PatientMedicineSlot[];
  duration_days: number | null;
  special_instructions: string | null;
}

interface PatientPrescription {
  prescription_id: string;
  approved_at: string | null;
  approved_by: string | null;
  medicines: PatientMedicine[];
}

interface PatientPlan {
  patient_phone: string;
  patient_name: string | null;
  prescriptions: PatientPrescription[];
}

interface PatientPortalProps {
  onOpenTeachBack?: () => void;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function formatTimeLabel(tod: PatientMedicineSlot["time_of_day"]): string {
  switch (tod) {
    case "morning":
      return "Morning";
    case "midday":
      return "Midday";
    case "evening":
      return "Evening";
    case "bedtime":
      return "Bedtime";
    default:
      return "Scheduled";
  }
}

function TimeIcon({ tod }: { tod: PatientMedicineSlot["time_of_day"] }) {
  switch (tod) {
    case "morning":
      return <Sunrise size={16} aria-hidden="true" />;
    case "midday":
      return <Sun size={16} aria-hidden="true" />;
    case "evening":
      return <Sunset size={16} aria-hidden="true" />;
    case "bedtime":
      return <Moon size={16} aria-hidden="true" />;
    default:
      return <Clock size={16} aria-hidden="true" />;
  }
}

function formatFoodLabel(
  food: PatientMedicineSlot["food_relation"]
): string | null {
  switch (food) {
    case "before":
      return "Before food";
    case "with":
      return "With food";
    case "after":
      return "After food";
    case "none":
      return "With or without food";
    default:
      return null;
  }
}

export function PatientPortal({ onOpenTeachBack }: PatientPortalProps) {
  const [phoneInput, setPhoneInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PatientPlan | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const digits = normalizePhone(phoneInput);
    if (!isValidPhone(digits)) {
      setError("Enter a phone number with 10 to 15 digits.");
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/patients/${encodeURIComponent(digits)}/medicines`,
        { headers: { Accept: "application/json" } }
      );
      const text = await res.text();
      let parsed: Record<string, unknown> | null = null;
      if (text) {
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsed = null;
        }
      }
      if (!res.ok) {
        const detail =
          (parsed && typeof parsed.detail === "string" && parsed.detail) ||
          `Could not load medicines (HTTP ${res.status}).`;
        throw new Error(detail);
      }
      setPlan(parsed as unknown as PatientPlan);
    } catch (err) {
      setPlan(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="pp-container">
      <section className="pp-hero-card">
        <div className="pp-hero-badge">
          <CheckCircle2 size={15} aria-hidden="true" />
          No login required for patients
        </div>
        <h1 className="pp-title">Your Medicines &amp; Daily Timings</h1>
        <p className="pp-subtitle">
          Enter your phone number to view the medicines, tablet counts, and
          timings approved by your pharmacist.
        </p>

        <form className="pp-search-form" onSubmit={handleLookup}>
          <label className="pp-sr-only" htmlFor="patient-phone-lookup">
            Patient Phone Number
          </label>
          <div className="pp-input-wrap">
            <Phone size={18} className="pp-input-icon" aria-hidden="true" />
            <input
              id="patient-phone-lookup"
              type="tel"
              inputMode="tel"
              className="pp-input"
              placeholder="Enter your phone number (e.g. 9876543210)"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="pp-search-btn" disabled={isLoading}>
            <Search size={18} aria-hidden="true" />
            {isLoading ? "Checking..." : "View My Medicines"}
          </button>
        </form>

        {error && (
          <div className="pp-alert pp-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {plan && (
        <section className="pp-results" aria-live="polite">
          <div className="pp-results-header">
            <div>
              <h2 className="pp-results-title">
                {plan.patient_name
                  ? `Medicines for ${plan.patient_name}`
                  : `Medicines for ${plan.patient_phone}`}
              </h2>
              <p className="pp-results-sub">
                Showing pharmacist-approved prescriptions
              </p>
            </div>
            {onOpenTeachBack && (
              <button
                type="button"
                className="pp-teachback-btn"
                onClick={onOpenTeachBack}
              >
                <UserCheck size={16} aria-hidden="true" />
                Practice Visual Guide
              </button>
            )}
          </div>

          {plan.prescriptions.length === 0 ? (
            <div className="pp-empty-card">
              <Pill size={28} className="pp-empty-icon" aria-hidden="true" />
              <h3>No approved medicines found yet</h3>
              <p>
                If a caregiver just uploaded your prescription, a pharmacist
                must verify and approve it before it appears here.
              </p>
            </div>
          ) : (
            <div className="pp-prescription-list">
              {plan.prescriptions.map((rx, rxIndex) => (
                <article
                  key={rx.prescription_id}
                  className="pp-prescription-card"
                >
                  <div className="pp-rx-meta">
                    <span className="pp-rx-tag">
                      Approved Prescription #{rxIndex + 1}
                    </span>
                    {rx.approved_by && (
                      <span className="pp-rx-approver">
                        Approved by {rx.approved_by}
                      </span>
                    )}
                  </div>

                  <div className="pp-med-grid">
                    {rx.medicines.map((med) => (
                      <div key={med.medicine_id} className="pp-med-card">
                        <div className="pp-med-head">
                          <div className="pp-med-name-wrap">
                            <Pill
                              size={18}
                              className="pp-med-icon"
                              aria-hidden="true"
                            />
                            <div>
                              <h3 className="pp-med-name">
                                {med.medicine_name}
                              </h3>
                              {med.strength && (
                                <span className="pp-med-strength">
                                  {med.strength}
                                </span>
                              )}
                            </div>
                          </div>
                          {med.dose_units != null && (
                            <span className="pp-dose-pill">
                              {med.dose_units} {med.dose_unit ?? "unit"}
                              {med.dose_units === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>

                        <div className="pp-slots">
                          {med.schedule.map((slot, idx) => {
                            const foodText = formatFoodLabel(
                              slot.food_relation
                            );
                            return (
                              <div key={idx} className="pp-slot-chip">
                                <span className="pp-slot-time">
                                  <TimeIcon tod={slot.time_of_day} />
                                  <strong>
                                    {formatTimeLabel(slot.time_of_day)}
                                  </strong>
                                  {slot.exact_time && (
                                    <span className="pp-exact-time">
                                      ({slot.exact_time})
                                    </span>
                                  )}
                                </span>
                                {foodText && (
                                  <span className="pp-slot-food">
                                    {foodText}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {(med.duration_days || med.special_instructions) && (
                          <div className="pp-med-footer">
                            {med.duration_days && (
                              <span className="pp-duration">
                                Duration: {med.duration_days} day
                                {med.duration_days === 1 ? "" : "s"}
                              </span>
                            )}
                            {med.special_instructions && (
                              <p className="pp-special">
                                Note: {med.special_instructions}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
