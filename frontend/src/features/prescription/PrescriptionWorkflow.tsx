import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileImage,
  FileText,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { isValidPhone, normalizePhone, ROLE_LABELS } from "../auth/authClient";
import {
  ApiRequestError,
  approvePrescription,
  checkBackendHealth,
  extractPrescription,
  submitPrescriptionReview,
  uploadPrescription,
} from "./api";
import {
  createSyntheticPrescriptionPreviewUrl,
  DEMO_SAMPLE_PRESETS,
  validateMedicinesForSafety,
} from "./demoBackend";
import type {
  DoseUnit,
  FoodRelation,
  MedicationRecord,
  MedicationScheduleEntry,
  PrescriptionRecord,
  PrescriptionStatus,
  TimeOfDay,
} from "./types";
import "./PrescriptionWorkflow.css";

interface PrescriptionWorkflowProps {
  onOpenVisualPlan?: (record: PrescriptionRecord) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

const ACCEPTED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".pdf"];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const LOW_CONFIDENCE_THRESHOLD = 0.8;

const TIME_OF_DAY_OPTIONS: { value: TimeOfDay; label: string }[] = [
  { value: "morning", label: "Morning" },
  { value: "midday", label: "Midday" },
  { value: "evening", label: "Evening" },
  { value: "bedtime", label: "Bedtime" },
];

const FOOD_RELATION_OPTIONS: { value: FoodRelation; label: string }[] = [
  { value: "unknown", label: "Unknown / Not stated" },
  { value: "before", label: "Before food" },
  { value: "with", label: "With food" },
  { value: "after", label: "After food" },
  { value: "none", label: "No food requirement" },
];

function isSupportedPrescriptionFile(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.has(file.type)) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createEmptyScheduleEntry(): MedicationScheduleEntry {
  return {
    time_of_day: null,
    exact_time: null,
    food_relation: "unknown",
  };
}

function createEmptyMedicine(index: number): MedicationRecord {
  return {
    medicine_id: `med-manual-${Date.now()}-${index}`,
    medicine_name: "",
    strength: null,
    dose_units: null,
    dose_unit: null,
    route: null,
    schedule: [createEmptyScheduleEntry()],
    duration_days: null,
    special_instructions: null,
    confidence: {},
    warnings: [],
    review_required: true,
  };
}

function StatusBadge({ status }: { status: PrescriptionStatus }) {
  switch (status) {
    case "uploaded":
      return (
        <span className="pd-badge pd-badge--uploaded" role="status">
          <FileCheck2 size={15} aria-hidden="true" />
          Uploaded
        </span>
      );
    case "extracting":
      return (
        <span className="pd-badge pd-badge--extracting" role="status">
          <Loader2 size={15} className="pd-spin" aria-hidden="true" />
          Extracting
        </span>
      );
    case "needs_review":
      return (
        <span className="pd-badge pd-badge--needs_review" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          Needs review
        </span>
      );
    case "blocked":
      return (
        <span className="pd-badge pd-badge--blocked" role="status">
          <ShieldAlert size={15} aria-hidden="true" />
          Blocked
        </span>
      );
    case "verified":
      return (
        <span className="pd-badge pd-badge--verified" role="status">
          <CheckCircle2 size={15} aria-hidden="true" />
          Verified
        </span>
      );
    case "approved":
      return (
        <span className="pd-badge pd-badge--approved" role="status">
          <BadgeCheck size={15} aria-hidden="true" />
          Approved
        </span>
      );
  }
}

function ExtractionModeBadge({
  mode,
}: {
  mode: "gemini" | "demo" | null;
}) {
  if (!mode) return null;
  if (mode === "gemini") {
    return (
      <span className="pd-badge pd-badge--gemini">
        <Sparkles size={14} aria-hidden="true" />
        Gemini AI Extraction
      </span>
    );
  }
  return (
    <span className="pd-badge pd-badge--demo">
      <FlaskConical size={14} aria-hidden="true" />
      Demo Mode (Not Gemini Output)
    </span>
  );
}

function ConfidencePill({
  score,
  isMissing,
}: {
  score: number | null | undefined;
  isMissing?: boolean;
}) {
  if (isMissing) {
    return (
      <span className="pd-conf pd-conf--missing">
        <ShieldAlert size={11} aria-hidden="true" />
        Missing
      </span>
    );
  }
  if (score === null || score === undefined) {
    return null;
  }
  const pct = Math.round(score * 100);
  if (score < LOW_CONFIDENCE_THRESHOLD) {
    return (
      <span className="pd-conf pd-conf--low">
        <AlertTriangle size={11} aria-hidden="true" />
        Low ({pct}%)
      </span>
    );
  }
  return <span className="pd-conf pd-conf--high">Conf {pct}%</span>;
}

export const PrescriptionWorkflow: React.FC<PrescriptionWorkflowProps> = ({
  onOpenVisualPlan,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { user, can } = useAuth();
  const canVerify = can("prescriptions:verify");
  const canApprove = can("prescriptions:approve");

  const [patientPhone, setPatientPhone] = useState<string>("");
  const [patientName, setPatientName] = useState<string>("");

  // Backend health & honest demo-mode toggle
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [useLocalDemo, setUseLocalDemo] = useState<boolean>(false);

  // Selected file & preview state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Prescription record & editable draft state
  const [record, setRecord] = useState<PrescriptionRecord | null>(null);
  const [draftMedicines, setDraftMedicines] = useState<MedicationRecord[]>([]);
  const [doseInputText, setDoseInputText] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [staffVerifiedCheck, setStaffVerifiedCheck] = useState(false);

  // Async action states
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejectionReasons, setRejectionReasons] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    const result = await checkBackendHealth();
    setBackendOnline(result.online);
    setBackendError(result.error || null);
    if (result.online) {
      setUseLocalDemo(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    return () => {
      if (filePreviewUrl && filePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  const syncRecordIntoForm = useCallback((nextRecord: PrescriptionRecord) => {
    setRecord(nextRecord);
    const cloned = structuredClone(nextRecord.medicines);
    setDraftMedicines(cloned);
    const initialDoseText: Record<string, string> = {};
    cloned.forEach((med) => {
      initialDoseText[med.medicine_id] =
        med.dose_units === null ? "" : String(med.dose_units);
    });
    setDoseInputText(initialDoseText);
    setHasUnsavedChanges(false);
    setStaffVerifiedCheck(
      nextRecord.status === "verified" || nextRecord.status === "approved"
    );
  }, []);

  const resetWorkflowForNewFile = useCallback(() => {
    setRecord(null);
    setDraftMedicines([]);
    setDoseInputText({});
    setHasUnsavedChanges(false);
    setStaffVerifiedCheck(false);
    setActionError(null);
    setRejectionReasons([]);
    setStatusMessage(null);
    setUploadProgress(0);
  }, []);

  const handleFileSelection = useCallback(
    async (file: File, demoPresetKey?: string) => {
      setUploadError(null);
      setActionError(null);
      setRejectionReasons([]);
      setStatusMessage(null);

      if (!demoPresetKey && !isSupportedPrescriptionFile(file)) {
        setUploadError(
          `Unsupported file type "${file.name}". Please upload a PNG, JPG, WEBP image, or PDF prescription.`
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError(
          `File "${file.name}" (${formatBytes(file.size)}) exceeds the 15 MB upload limit.`
        );
        return;
      }

      if (!backendOnline && !useLocalDemo && !demoPresetKey) {
        setUploadError(
          "Backend API (/api/health) is currently offline. Retry backend connection or enable Local Demo Mode above to test the workflow."
        );
        return;
      }

      if (filePreviewUrl && filePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(filePreviewUrl);
      }

      setSelectedFile(file);
      if (demoPresetKey) {
        setFilePreviewUrl(createSyntheticPrescriptionPreviewUrl(demoPresetKey));
      } else {
        setFilePreviewUrl(URL.createObjectURL(file));
      }

      const normalizedPhone = normalizePhone(patientPhone);
      if (!isValidPhone(normalizedPhone)) {
        setUploadError(
          "Enter the patient's 10 to 15 digit phone number before uploading."
        );
        return;
      }

      resetWorkflowForNewFile();
      setIsUploading(true);
      setUploadProgress(5);

      try {
        const activeDemo = Boolean(demoPresetKey) || useLocalDemo;
        const uploaded = await uploadPrescription(file, {
          useLocalDemo: activeDemo,
          demoPresetKey,
          patientPhone: normalizedPhone,
          patientName: patientName.trim() || null,
          onProgress: (pct) => setUploadProgress(pct),
        });
        setRecord({
          id: uploaded.id,
          status: uploaded.status,
          extraction_mode: activeDemo ? "demo" : null,
          medicines: [],
          warnings: [],
          approved_at: null,
        });
        setStatusMessage(
          `Prescription uploaded (ID: ${uploaded.id}). Ready to run extraction.`
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Prescription upload failed. Please try again.";
        setUploadError(message);
      } finally {
        setIsUploading(false);
      }
    },
    [backendOnline, filePreviewUrl, patientName, patientPhone, resetWorkflowForNewFile, useLocalDemo]
  );

  const handleLoadDemoPreset = async (presetKey: string) => {
    const preset = DEMO_SAMPLE_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setUseLocalDemo(true);
    const syntheticSvg = decodeURIComponent(
      createSyntheticPrescriptionPreviewUrl(preset.key).split(",")[1] || ""
    );
    const syntheticFile = new File([syntheticSvg], preset.fileName, {
      type: preset.fileType,
    });
    await handleFileSelection(syntheticFile, preset.key);
  };

  const handleStartExtraction = async () => {
    if (!record) return;
    setActionError(null);
    setRejectionReasons([]);
    setStatusMessage(null);
    setIsExtracting(true);
    setRecord((prev) => (prev ? { ...prev, status: "extracting" } : prev));

    try {
      const extracted = await extractPrescription(record.id, useLocalDemo);
      syncRecordIntoForm(extracted);
      setStatusMessage(
        extracted.extraction_mode === "gemini"
          ? "Extraction completed via Gemini. Review every medicine field before verifying."
          : "Extraction completed in Demo Mode (simulated data, not Gemini output). Review every field carefully."
      );
    } catch (err) {
      setRecord((prev) => (prev ? { ...prev, status: "uploaded" } : prev));
      setActionError(
        err instanceof Error ? err.message : "Extraction failed."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const markFormEdited = () => {
    setHasUnsavedChanges(true);
    setStaffVerifiedCheck(false);
    setRejectionReasons([]);
    setActionError(null);
  };

  const updateMedicine = (
    medIndex: number,
    updater: (med: MedicationRecord) => MedicationRecord
  ) => {
    markFormEdited();
    setDraftMedicines((prev) =>
      prev.map((med, idx) => (idx === medIndex ? updater(med) : med))
    );
  };

  const handleDoseTextChange = (medIndex: number, raw: string) => {
    const med = draftMedicines[medIndex];
    if (!med) return;
    markFormEdited();
    setDoseInputText((prev) => ({ ...prev, [med.medicine_id]: raw }));

    const trimmed = raw.trim();
    if (!trimmed) {
      updateMedicine(medIndex, (m) => ({ ...m, dose_units: null }));
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isInteger(parsed) && parsed > 0) {
      updateMedicine(medIndex, (m) => ({ ...m, dose_units: parsed }));
    } else {
      updateMedicine(medIndex, (m) => ({ ...m, dose_units: null }));
    }
  };

  const handleAddMedicine = () => {
    markFormEdited();
    const newMed = createEmptyMedicine(draftMedicines.length + 1);
    setDraftMedicines((prev) => [...prev, newMed]);
    setDoseInputText((prev) => ({ ...prev, [newMed.medicine_id]: "" }));
  };

  const handleRemoveMedicine = (medIndex: number) => {
    markFormEdited();
    const removed = draftMedicines[medIndex];
    setDraftMedicines((prev) => prev.filter((_, idx) => idx !== medIndex));
    if (removed) {
      setDoseInputText((prev) => {
        const next = { ...prev };
        delete next[removed.medicine_id];
        return next;
      });
    }
  };

  const handleSaveReview = async (verifyAndConfirm: boolean) => {
    if (!record) return;
    setActionError(null);
    setRejectionReasons([]);
    setStatusMessage(null);
    setIsSavingReview(true);

    try {
      const updated = await submitPrescriptionReview(
        record.id,
        {
          medicines: draftMedicines,
          staff_verified: verifyAndConfirm,
          expected_version: record.version ?? 1,
          reviewer: user?.name || "staff-reviewer",
        },
        useLocalDemo
      );
      syncRecordIntoForm(updated);
      if (updated.status === "verified") {
        setStatusMessage(
          "Staff corrections and verification saved. Prescription is ready for backend approval."
        );
      } else if (updated.status === "blocked") {
        setActionError(
          "Changes saved, but prescription remains blocked due to missing or unsupported mandatory fields."
        );
      } else {
        setStatusMessage(
          "Corrections saved. Complete review confirmation when ready to verify."
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to save review corrections."
      );
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleApprove = async () => {
    if (!record) return;
    setActionError(null);
    setRejectionReasons([]);
    setStatusMessage(null);
    setIsApproving(true);

    try {
      const approved = await approvePrescription(
        record.id,
        useLocalDemo,
        record.version ?? 1,
        user?.name || "pharmacist-reviewer"
      );
      syncRecordIntoForm(approved);
      setStatusMessage(
        "Backend confirmed clinical approval. Visual medication plan and package labels are now unlocked."
      );
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setActionError(err.message);
        if (err.rejection?.reasons && err.rejection.reasons.length > 0) {
          setRejectionReasons(err.rejection.reasons);
        }
      } else {
        setActionError(
          err instanceof Error ? err.message : "Approval request was rejected."
        );
      }
    } finally {
      setIsApproving(false);
    }
  };

  const localSafety = useMemo(
    () => validateMedicinesForSafety(draftMedicines),
    [draftMedicines]
  );

  const hasInvalidDoseInput = useMemo(() => {
    return draftMedicines.some((med) => {
      const raw = (doseInputText[med.medicine_id] ?? "").trim();
      if (!raw) return false;
      const num = Number(raw);
      return !Number.isInteger(num) || num <= 0;
    });
  }, [doseInputText, draftMedicines]);

  const canVerifyAndSave =
    canVerify &&
    Boolean(record) &&
    record?.status !== "uploaded" &&
    record?.status !== "extracting" &&
    staffVerifiedCheck &&
    localSafety.blockingErrors.length === 0 &&
    !hasInvalidDoseInput &&
    !isSavingReview &&
    !isExtracting;

  const canRequestApproval =
    canApprove &&
    Boolean(record) &&
    record?.status === "verified" &&
    !hasUnsavedChanges &&
    localSafety.blockingErrors.length === 0 &&
    !hasInvalidDoseInput &&
    !isApproving &&
    !isSavingReview;

  // Stepper progress calculation
  const currentStepIndex = useMemo(() => {
    if (!record) return 0; // Upload
    if (record.status === "uploaded" || record.status === "extracting") return 1; // Extract
    if (record.status === "approved") return 6; // Continue
    if (record.status === "verified" && !hasUnsavedChanges) return 5; // Approve
    if (hasUnsavedChanges) return 3; // Correct
    if (staffVerifiedCheck && localSafety.blockingErrors.length === 0) return 4; // Verify
    return 2; // Review
  }, [hasUnsavedChanges, localSafety.blockingErrors.length, record, staffVerifiedCheck]);

  const journeySteps = [
    "Upload",
    "Extract",
    "Review",
    "Correct",
    "Verify",
    "Approve",
    "Continue",
  ];

  const isPdfFile =
    selectedFile?.type === "application/pdf" ||
    selectedFile?.name.toLowerCase().endsWith(".pdf");

  return (
    <div className="pd-shell">
      <header className="pd-topbar">
        <div className="pd-topbar-inner">
          <div className="pd-brand">
            <div className="pd-brand-icon" aria-hidden="true">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="pd-brand-title">
                PictaDose — Staff Prescription Review
              </h1>
              <p className="pd-brand-sub">
                Verify extracted instructions before generating a text-free
                patient plan
              </p>
            </div>
          </div>
          <div className="pd-topbar-badges">
            {record && <StatusBadge status={record.status} />}
            <ExtractionModeBadge mode={record?.extraction_mode ?? null} />
          </div>
        </div>
      </header>

      <main className="pd-main">
        {/* Backend connection / Demo Mode banner */}
        <section
          className={`pd-conn-banner ${
            backendOnline === false ? "pd-conn-banner--offline" : ""
          }`}
          aria-label="Backend connection status"
        >
          <div className="pd-conn-info">
            {backendOnline ? (
              <Wifi size={18} color="#0D9488" aria-hidden="true" />
            ) : (
              <WifiOff size={18} color="#92400E" aria-hidden="true" />
            )}
            <div>
              {backendOnline === null && (
                <strong>Checking backend API (/api/health)…</strong>
              )}
              {backendOnline === true && (
                <>
                  <strong>Backend API connected</strong> — requests route to{" "}
                  <code>/api/prescriptions/*</code>.
                </>
              )}
              {backendOnline === false && (
                <>
                  <strong>Backend API offline</strong> ({backendError || "unreachable"}
                  ).{" "}
                  {useLocalDemo
                    ? "Local Demo Mode is active — extraction and approval are simulated locally and labelled Demo Mode."
                    : "Start the backend server or enable Local Demo Mode to preview the workflow."}
                </>
              )}
            </div>
          </div>
          <div className="pd-conn-actions">
            <button
              type="button"
              className="pd-btn pd-btn--outline pd-btn--sm"
              onClick={() => void refreshHealth()}
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry Backend
            </button>
            {backendOnline === false && (
              <button
                type="button"
                className="pd-btn pd-btn--navy pd-btn--sm"
                onClick={() => setUseLocalDemo((v) => !v)}
              >
                <FlaskConical size={14} aria-hidden="true" />
                {useLocalDemo ? "Disable Demo Mode" : "Enable Local Demo Mode"}
              </button>
            )}
          </div>
        </section>

        {/* Visible 7-stage user journey */}
        <nav className="pd-stepper-card" aria-label="Prescription workflow steps">
          <ol className="pd-stepper">
            {journeySteps.map((label, idx) => {
              const isDone =
                idx < currentStepIndex ||
                (idx === 6 && record?.status === "approved");
              const isActive =
                idx === currentStepIndex && record?.status !== "approved";
              return (
                <li
                  key={label}
                  className={`pd-step ${isDone ? "pd-step--done" : ""} ${
                    isActive ? "pd-step--active" : ""
                  }`}
                  aria-current={isActive ? "step" : undefined}
                >
                  <span className="pd-step-num" aria-hidden="true">
                    {isDone ? "✓" : idx + 1}
                  </span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="pd-workspace">
          {/* LEFT COLUMN: Upload, Preview, Extract */}
          <div className="pd-col">
            <section className="pd-card" aria-labelledby="upload-heading">
              <div className="pd-card-header">
                <h2 id="upload-heading" className="pd-card-title">
                  <Upload size={18} aria-hidden="true" />
                  1. Upload Prescription
                </h2>
                {selectedFile && (
                  <span className="pd-muted">{formatBytes(selectedFile.size)}</span>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: "0.75rem",
                  marginBottom: "0.9rem",
                }}
              >
                <div>
                  <label
                    htmlFor="staff-patient-phone"
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      marginBottom: "0.3rem",
                    }}
                  >
                    Patient Phone Number *
                  </label>
                  <input
                    id="staff-patient-phone"
                    type="tel"
                    inputMode="tel"
                    className="pd-input"
                    placeholder="e.g. 9876543210"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    style={{ fontSize: "16px", minHeight: "44px" }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="staff-patient-name"
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      marginBottom: "0.3rem",
                    }}
                  >
                    Patient Name (optional)
                  </label>
                  <input
                    id="staff-patient-name"
                    type="text"
                    className="pd-input"
                    placeholder="e.g. Asha Devi"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    style={{ fontSize: "16px", minHeight: "44px" }}
                  />
                </div>
              </div>

              <label
                className={`pd-dropzone ${isDragOver ? "pd-dropzone--active" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void handleFileSelection(dropped);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="pd-file-input"
                  accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                  onChange={(e) => {
                    const chosen = e.target.files?.[0];
                    if (chosen) void handleFileSelection(chosen);
                    e.target.value = "";
                  }}
                />
                <FileImage size={28} color="#0D9488" aria-hidden="true" />
                <strong>Select or drop a prescription image or PDF</strong>
                <span className="pd-muted">
                  Accepted formats: PNG, JPG, WEBP, PDF (max 15 MB)
                </span>
                <span className="pd-btn pd-btn--outline pd-btn--sm">
                  Browse Files
                </span>
              </label>

              {uploadError && (
                <div
                  className="pd-alert pd-alert--error"
                  style={{ marginTop: "0.85rem" }}
                  role="alert"
                >
                  <ShieldAlert size={18} aria-hidden="true" />
                  <div>
                    <strong>Upload Error:</strong> {uploadError}
                  </div>
                </div>
              )}

              {selectedFile && (
                <div className="pd-file-meta">
                  <div>
                    <strong>File:</strong> {selectedFile.name}
                  </div>
                  <div>
                    <strong>Type:</strong>{" "}
                    {selectedFile.type || "Unknown MIME type"}
                  </div>
                  <div>
                    <strong>Upload progress:</strong> {uploadProgress}%
                    {isUploading ? " (Uploading…)" : ""}
                  </div>
                  <div
                    className="pd-progress-track"
                    role="progressbar"
                    aria-valuenow={uploadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="pd-progress-fill"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {filePreviewUrl && (
                <div className="pd-preview-box">
                  {isPdfFile ? (
                    <object
                      data={filePreviewUrl}
                      type="application/pdf"
                      className="pd-preview-pdf"
                      aria-label="Uploaded PDF prescription preview"
                    >
                      <div className="pd-empty-state">
                        <FileText size={28} aria-hidden="true" />
                        <span>PDF preview unavailable in this browser.</span>
                        <a
                          href={filePreviewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="pd-btn pd-btn--outline pd-btn--sm"
                        >
                          Open PDF in New Tab
                        </a>
                      </div>
                    </object>
                  ) : (
                    <img
                      src={filePreviewUrl}
                      alt={`Prescription preview for ${selectedFile?.name ?? "uploaded file"}`}
                      className="pd-preview-img"
                    />
                  )}
                </div>
              )}

              {/* Synthetic test prescriptions when backend is offline / demo testing */}
              {backendOnline === false && (
                <div className="pd-sample-list">
                  <span className="pd-label">
                    Synthetic Demo Samples (no real patient data):
                  </span>
                  {DEMO_SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      className="pd-sample-btn"
                      onClick={() => void handleLoadDemoPreset(preset.key)}
                    >
                      <span className="pd-sample-title">{preset.label}</span>
                      <span className="pd-sample-desc">
                        {preset.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Step 2: Extraction trigger */}
            <section className="pd-card" aria-labelledby="extract-heading">
              <div className="pd-card-header">
                <h2 id="extract-heading" className="pd-card-title">
                  <Sparkles size={18} aria-hidden="true" />
                  2. Extract Prescription Fields
                </h2>
              </div>
              <p className="pd-muted" style={{ marginBottom: "0.85rem" }}>
                Extraction reads visible medicine details without guessing
                unclear handwriting. Any missing or ambiguous instruction is
                flagged for staff review.
              </p>
              <button
                type="button"
                className="pd-btn pd-btn--primary"
                style={{ width: "100%" }}
                disabled={!record || isUploading || isExtracting}
                onClick={() => void handleStartExtraction()}
              >
                {isExtracting ? (
                  <>
                    <Loader2 size={17} className="pd-spin" aria-hidden="true" />
                    Extracting Prescription Details…
                  </>
                ) : record && record.medicines.length > 0 ? (
                  <>
                    <RefreshCw size={17} aria-hidden="true" />
                    Re-run Extraction
                  </>
                ) : (
                  <>
                    <Sparkles size={17} aria-hidden="true" />
                    Start Extraction
                  </>
                )}
              </button>
            </section>
          </div>

          {/* RIGHT COLUMN: Review, Correct, Verify, Approve, Continue */}
          <div className="pd-col">
            {statusMessage && (
              <div className="pd-alert pd-alert--info" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <div>{statusMessage}</div>
              </div>
            )}

            {actionError && (
              <div className="pd-alert pd-alert--error" role="alert">
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>Action Required:</strong> {actionError}
                  {rejectionReasons.length > 0 && (
                    <ul>
                      {rejectionReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {record && record.warnings.length > 0 && (
              <div className="pd-alert pd-alert--warning" role="status">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>Prescription Review Warnings</strong>
                  <ul>
                    {record.warnings.map((warn, idx) => (
                      <li key={idx}>{warn}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {hasUnsavedChanges && (
              <div className="pd-alert pd-alert--warning" role="status">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>Unsaved staff corrections:</strong> Saving changes
                  requires re-verification and treats any previously generated
                  visual plan as outdated.
                </div>
              </div>
            )}

            {/* Review & Correction Card */}
            <section className="pd-card" aria-labelledby="review-heading">
              <div className="pd-card-header">
                <h2 id="review-heading" className="pd-card-title">
                  <ClipboardCheck size={18} aria-hidden="true" />
                  3–4. Review &amp; Correct Extracted Medicines
                </h2>
                {record &&
                  record.status !== "uploaded" &&
                  record.status !== "extracting" && (
                    <button
                      type="button"
                      className="pd-btn pd-btn--outline pd-btn--sm"
                      onClick={handleAddMedicine}
                    >
                      <Plus size={15} aria-hidden="true" />
                      Add Medicine
                    </button>
                  )}
              </div>

              {!record && (
                <div className="pd-empty-state">
                  <Upload size={30} color="#64748B" aria-hidden="true" />
                  <strong>No prescription uploaded yet</strong>
                  <span>
                    Upload a prescription image or PDF on the left (or load a
                    synthetic demo sample) to begin.
                  </span>
                </div>
              )}

              {record && record.status === "uploaded" && (
                <div className="pd-empty-state">
                  <Sparkles size={30} color="#0D9488" aria-hidden="true" />
                  <strong>Prescription uploaded (ID: {record.id})</strong>
                  <span>
                    Click <strong>Start Extraction</strong> to inspect
                    medicines, doses, and confidence flags.
                  </span>
                </div>
              )}

              {record && record.status === "extracting" && (
                <div className="pd-empty-state">
                  <Loader2
                    size={32}
                    color="#0D9488"
                    className="pd-spin"
                    aria-hidden="true"
                  />
                  <strong>Extracting structured medication fields…</strong>
                  <span>
                    Unclear handwriting will be flagged rather than guessed.
                  </span>
                </div>
              )}

              {record &&
                record.status !== "uploaded" &&
                record.status !== "extracting" && (
                  <div className="pd-col">
                    {draftMedicines.length === 0 ? (
                      <div className="pd-alert pd-alert--warning">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <div>
                          No medicines were extracted. Add a medicine manually
                          if visible on the prescription.
                        </div>
                      </div>
                    ) : (
                      draftMedicines.map((med, medIndex) => {
                        const rawDose = doseInputText[med.medicine_id] ?? "";
                        const doseInvalid =
                          rawDose.trim() !== "" &&
                          (!Number.isInteger(Number(rawDose.trim())) ||
                            Number(rawDose.trim()) <= 0);
                        const doseMissing = med.dose_units === null;
                        const unitMissing =
                          med.dose_unit !== "tablet" &&
                          med.dose_unit !== "capsule";
                        const nameMissing = !med.medicine_name.trim();
                        const strengthLow =
                          (med.confidence.strength ?? 1) <
                          LOW_CONFIDENCE_THRESHOLD;
                        const scheduleMissingTime = med.schedule.some(
                          (s) => !s.time_of_day
                        );
                        const hasFlags =
                          med.review_required ||
                          med.warnings.length > 0 ||
                          nameMissing ||
                          doseMissing ||
                          unitMissing ||
                          scheduleMissingTime;

                        return (
                          <article
                            key={med.medicine_id}
                            className={`pd-med-card ${
                              hasFlags ? "pd-med-card--flagged" : ""
                            }`}
                          >
                            <div className="pd-card-header" style={{ marginBottom: 0 }}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.55rem",
                                  flexWrap: "wrap",
                                }}
                              >
                                <strong>
                                  Medicine #{medIndex + 1}
                                  {med.medicine_name
                                    ? `: ${med.medicine_name}`
                                    : ""}
                                </strong>
                                {hasFlags && (
                                  <span className="pd-badge pd-badge--needs_review">
                                    <AlertTriangle size={13} aria-hidden="true" />
                                    Review flagged
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                className="pd-btn pd-btn--danger-ghost"
                                onClick={() => handleRemoveMedicine(medIndex)}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                Remove
                              </button>
                            </div>

                            {med.warnings.length > 0 && (
                              <div className="pd-alert pd-alert--warning">
                                <AlertTriangle size={16} aria-hidden="true" />
                                <ul>
                                  {med.warnings.map((w, wIdx) => (
                                    <li key={wIdx}>{w}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <div className="pd-form-grid">
                              {/* Medicine Name */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-name-${med.medicine_id}`}
                                  >
                                    Medicine Name *
                                  </label>
                                  <ConfidencePill
                                    score={med.confidence.medicine_name}
                                    isMissing={nameMissing}
                                  />
                                </div>
                                <input
                                  id={`med-name-${med.medicine_id}`}
                                  type="text"
                                  className={`pd-input ${
                                    nameMissing ? "pd-input--error" : ""
                                  }`}
                                  value={med.medicine_name}
                                  placeholder="e.g. Amoxicillin"
                                  onChange={(e) =>
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      medicine_name: e.target.value,
                                    }))
                                  }
                                />
                              </div>

                              {/* Strength */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-strength-${med.medicine_id}`}
                                  >
                                    Prescribed Strength
                                  </label>
                                  <ConfidencePill
                                    score={med.confidence.strength}
                                    isMissing={!med.strength}
                                  />
                                </div>
                                <input
                                  id={`med-strength-${med.medicine_id}`}
                                  type="text"
                                  className={`pd-input ${
                                    !med.strength || strengthLow
                                      ? "pd-input--flagged"
                                      : ""
                                  }`}
                                  value={med.strength ?? ""}
                                  placeholder="Unstated — enter only if written"
                                  onChange={(e) =>
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      strength: e.target.value || null,
                                    }))
                                  }
                                />
                              </div>

                              {/* Dose Quantity (Whole integers only) */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-dose-${med.medicine_id}`}
                                  >
                                    Dose Quantity *
                                  </label>
                                  <ConfidencePill
                                    score={med.confidence.dose_units}
                                    isMissing={doseMissing}
                                  />
                                </div>
                                <input
                                  id={`med-dose-${med.medicine_id}`}
                                  type="number"
                                  min={1}
                                  step={1}
                                  className={`pd-input ${
                                    doseInvalid || doseMissing
                                      ? "pd-input--error"
                                      : ""
                                  }`}
                                  value={rawDose}
                                  placeholder="Whole integer (e.g. 1, 2)"
                                  onChange={(e) =>
                                    handleDoseTextChange(
                                      medIndex,
                                      e.target.value
                                    )
                                  }
                                />
                                {doseInvalid && (
                                  <span className="pd-field-hint pd-field-hint--err">
                                    MVP supports positive whole integers only
                                    (no half tablets).
                                  </span>
                                )}
                              </div>

                              {/* Dose Unit */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-unit-${med.medicine_id}`}
                                  >
                                    Dose Unit (MVP) *
                                  </label>
                                  <ConfidencePill
                                    score={med.confidence.dose_unit}
                                    isMissing={unitMissing}
                                  />
                                </div>
                                <select
                                  id={`med-unit-${med.medicine_id}`}
                                  className={`pd-select ${
                                    unitMissing ? "pd-select--error" : ""
                                  }`}
                                  value={med.dose_unit ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      dose_unit:
                                        val === "tablet" || val === "capsule"
                                          ? (val as DoseUnit)
                                          : null,
                                    }));
                                  }}
                                >
                                  <option value="">
                                    -- Select tablet or capsule --
                                  </option>
                                  <option value="tablet">Tablet</option>
                                  <option value="capsule">Capsule</option>
                                </select>
                              </div>

                              {/* Route */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-route-${med.medicine_id}`}
                                  >
                                    Route
                                  </label>
                                  <ConfidencePill score={med.confidence.route} />
                                </div>
                                <input
                                  id={`med-route-${med.medicine_id}`}
                                  type="text"
                                  className="pd-input"
                                  value={med.route ?? ""}
                                  placeholder="e.g. Oral"
                                  onChange={(e) =>
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      route: e.target.value || null,
                                    }))
                                  }
                                />
                              </div>

                              {/* Duration */}
                              <div className="pd-field">
                                <div className="pd-label-row">
                                  <label
                                    className="pd-label"
                                    htmlFor={`med-dur-${med.medicine_id}`}
                                  >
                                    Duration (days)
                                  </label>
                                  <ConfidencePill
                                    score={med.confidence.duration_days}
                                  />
                                </div>
                                <input
                                  id={`med-dur-${med.medicine_id}`}
                                  type="number"
                                  min={1}
                                  step={1}
                                  className="pd-input"
                                  value={med.duration_days ?? ""}
                                  placeholder="Unstated"
                                  onChange={(e) => {
                                    const val = e.target.value.trim();
                                    const num = Number(val);
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      duration_days:
                                        val && Number.isInteger(num) && num > 0
                                          ? num
                                          : null,
                                    }));
                                  }}
                                />
                              </div>

                              {/* Special instructions */}
                              <div className="pd-field pd-field--full">
                                <label
                                  className="pd-label"
                                  htmlFor={`med-inst-${med.medicine_id}`}
                                >
                                  Special Instructions (staff reference)
                                </label>
                                <textarea
                                  id={`med-inst-${med.medicine_id}`}
                                  rows={2}
                                  className="pd-textarea"
                                  value={med.special_instructions ?? ""}
                                  placeholder="Only enter instructions explicitly stated on the prescription"
                                  onChange={(e) =>
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      special_instructions:
                                        e.target.value || null,
                                    }))
                                  }
                                />
                              </div>
                            </div>

                            {/* Schedule & Frequency */}
                            <div className="pd-schedule-box">
                              <div className="pd-card-header" style={{ marginBottom: 0 }}>
                                <div>
                                  <span className="pd-label">
                                    Administration Schedule * (Frequency:{" "}
                                    {med.schedule.length}{" "}
                                    {med.schedule.length === 1
                                      ? "time/day"
                                      : "times/day"}
                                    )
                                  </span>
                                  <ConfidencePill
                                    score={med.confidence.schedule}
                                    isMissing={scheduleMissingTime}
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="pd-btn pd-btn--outline pd-btn--sm"
                                  onClick={() =>
                                    updateMedicine(medIndex, (m) => ({
                                      ...m,
                                      schedule: [
                                        ...m.schedule,
                                        createEmptyScheduleEntry(),
                                      ],
                                    }))
                                  }
                                >
                                  <Plus size={14} aria-hidden="true" />
                                  Add Time Slot
                                </button>
                              </div>

                              {med.schedule.map((slot, slotIdx) => {
                                const timeMissing = !slot.time_of_day;
                                const foodUnknown =
                                  slot.food_relation === "unknown";
                                return (
                                  <div
                                    key={slotIdx}
                                    className="pd-schedule-row"
                                  >
                                    <div className="pd-field">
                                      <label
                                        className="pd-label"
                                        htmlFor={`slot-tod-${med.medicine_id}-${slotIdx}`}
                                      >
                                        Time of Day *
                                      </label>
                                      <select
                                        id={`slot-tod-${med.medicine_id}-${slotIdx}`}
                                        className={`pd-select ${
                                          timeMissing ? "pd-select--error" : ""
                                        }`}
                                        value={slot.time_of_day ?? ""}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          updateMedicine(medIndex, (m) => ({
                                            ...m,
                                            schedule: m.schedule.map(
                                              (entry, idx) =>
                                                idx === slotIdx
                                                  ? {
                                                      ...entry,
                                                      time_of_day: val
                                                        ? (val as TimeOfDay)
                                                        : null,
                                                    }
                                                  : entry
                                            ),
                                          }));
                                        }}
                                      >
                                        <option value="">
                                          -- Unstated / Select --
                                        </option>
                                        {TIME_OF_DAY_OPTIONS.map((opt) => (
                                          <option
                                            key={opt.value}
                                            value={opt.value}
                                          >
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="pd-field">
                                      <label
                                        className="pd-label"
                                        htmlFor={`slot-time-${med.medicine_id}-${slotIdx}`}
                                      >
                                        Exact Time
                                      </label>
                                      <input
                                        id={`slot-time-${med.medicine_id}-${slotIdx}`}
                                        type="text"
                                        className="pd-input"
                                        value={slot.exact_time ?? ""}
                                        placeholder="If stated (08:00)"
                                        onChange={(e) =>
                                          updateMedicine(medIndex, (m) => ({
                                            ...m,
                                            schedule: m.schedule.map(
                                              (entry, idx) =>
                                                idx === slotIdx
                                                  ? {
                                                      ...entry,
                                                      exact_time:
                                                        e.target.value || null,
                                                    }
                                                  : entry
                                            ),
                                          }))
                                        }
                                      />
                                    </div>

                                    <div className="pd-field">
                                      <label
                                        className="pd-label"
                                        htmlFor={`slot-food-${med.medicine_id}-${slotIdx}`}
                                      >
                                        Food Relationship
                                      </label>
                                      <select
                                        id={`slot-food-${med.medicine_id}-${slotIdx}`}
                                        className={`pd-select ${
                                          foodUnknown ? "pd-select--flagged" : ""
                                        }`}
                                        value={slot.food_relation}
                                        onChange={(e) =>
                                          updateMedicine(medIndex, (m) => ({
                                            ...m,
                                            schedule: m.schedule.map(
                                              (entry, idx) =>
                                                idx === slotIdx
                                                  ? {
                                                      ...entry,
                                                      food_relation: e.target
                                                        .value as FoodRelation,
                                                    }
                                                  : entry
                                            ),
                                          }))
                                        }
                                      >
                                        {FOOD_RELATION_OPTIONS.map((opt) => (
                                          <option
                                            key={opt.value}
                                            value={opt.value}
                                          >
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <button
                                      type="button"
                                      className="pd-btn pd-btn--danger-ghost"
                                      disabled={med.schedule.length <= 1}
                                      title="Remove time slot"
                                      onClick={() =>
                                        updateMedicine(medIndex, (m) => ({
                                          ...m,
                                          schedule: m.schedule.filter(
                                            (_, idx) => idx !== slotIdx
                                          ),
                                        }))
                                      }
                                    >
                                      <Trash2 size={14} aria-hidden="true" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}
            </section>

            {/* Step 5 & 6: Verify & Approve */}
            {record &&
              record.status !== "uploaded" &&
              record.status !== "extracting" && (
                <section className="pd-card" aria-labelledby="verify-heading">
                  <div className="pd-card-header">
                    <h2 id="verify-heading" className="pd-card-title">
                      <ShieldCheck size={18} aria-hidden="true" />
                      5–6. Staff Verification &amp; Clinical Approval
                    </h2>
                    <StatusBadge status={record.status} />
                  </div>

                  <div className="pd-action-bar">
                    {user && !canApprove && (
                      <div className="pd-alert pd-alert--warn" role="status">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <div>
                          <strong>
                            Signed in as {ROLE_LABELS[user.role]}:
                          </strong>{" "}
                          You can upload prescriptions and save draft tablet
                          details. Only a <strong>Pharmacist</strong> can verify
                          and approve before the patient sees their medicines.
                        </div>
                      </div>
                    )}

                    {localSafety.blockingErrors.length > 0 && (
                      <div className="pd-alert pd-alert--error">
                        <ShieldAlert size={18} aria-hidden="true" />
                        <div>
                          <strong>
                            Blocked from verification/approval until resolved:
                          </strong>
                          <ul>
                            {localSafety.blockingErrors.map((err, idx) => (
                              <li key={idx}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    <label className="pd-verify-check">
                      <input
                        type="checkbox"
                        className="pd-checkbox"
                        checked={staffVerifiedCheck}
                        disabled={localSafety.blockingErrors.length > 0}
                        onChange={(e) =>
                          setStaffVerifiedCheck(e.target.checked)
                        }
                      />
                      <span>
                        I have compared all extracted medicines, whole-unit
                        doses, administration times, and uncertainties against
                        the prescription image/PDF and explicitly confirm them
                        without guessing.
                      </span>
                    </label>

                    <div className="pd-btn-row">
                      <div className="pd-btn-group">
                        <button
                          type="button"
                          className="pd-btn pd-btn--outline"
                          disabled={isSavingReview || isApproving}
                          onClick={() => void handleSaveReview(false)}
                        >
                          {isSavingReview
                            ? "Saving…"
                            : "Save Draft Corrections"}
                        </button>
                        <button
                          type="button"
                          className="pd-btn pd-btn--navy"
                          disabled={!canVerifyAndSave}
                          onClick={() => void handleSaveReview(true)}
                        >
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {isSavingReview
                            ? "Verifying…"
                            : "Save & Verify Review"}
                        </button>
                      </div>

                      <button
                        type="button"
                        className="pd-btn pd-btn--primary"
                        disabled={!canRequestApproval}
                        onClick={() => void handleApprove()}
                      >
                        {isApproving ? (
                          <>
                            <Loader2
                              size={16}
                              className="pd-spin"
                              aria-hidden="true"
                            />
                            Requesting Backend Approval…
                          </>
                        ) : (
                          <>
                            <BadgeCheck size={16} aria-hidden="true" />
                            Approve Prescription
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </section>
              )}

            {/* Step 7: Continue to Visual Plan & Package Labels */}
            {record?.status === "approved" && !hasUnsavedChanges && (
              <section
                className="pd-card"
                style={{
                  borderColor: "#059669",
                  backgroundColor: "#ECFDF5",
                }}
                aria-labelledby="continue-heading"
              >
                <div className="pd-card-header">
                  <h2 id="continue-heading" className="pd-card-title">
                    <BadgeCheck size={20} color="#059669" aria-hidden="true" />
                    7. Approved — Ready for Visual Plan &amp; Package Labels
                  </h2>
                  {record.approved_at && (
                    <span className="pd-muted">
                      Approved at{" "}
                      {new Date(record.approved_at).toLocaleString()}
                    </span>
                  )}
                </div>
                <p
                  className="pd-muted"
                  style={{ color: "#065F46", marginBottom: "0.9rem" }}
                >
                  Backend approval is confirmed for prescription{" "}
                  <strong>{record.id}</strong> ({record.medicines.length}{" "}
                  {record.medicines.length === 1 ? "medicine" : "medicines"}).
                  Continue to the patient visual plan workflow to generate the
                  text-free medication plan and package labels.
                </p>
                <button
                  type="button"
                  className="pd-btn pd-btn--primary"
                  onClick={() => onOpenVisualPlan?.(record)}
                >
                  Open Visual Medication Plan &amp; Package Labels
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default PrescriptionWorkflow;
