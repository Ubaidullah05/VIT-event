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
  HeartHandshake,
  ListChecks,
  Loader2,
  LogIn,
  Phone,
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
import { useLanguage } from "../i18n";
import {
  ApiRequestError,
  approvePrescription,
  checkBackendHealth,
  extractPrescription,
  getPrescription,
  hasPermission,
  listPrescriptions,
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
  PrescriptionSummary,
  TimeOfDay,
  UserPublic,
} from "./types";
import "./PrescriptionWorkflow.css";

interface PrescriptionWorkflowProps {
  currentUser?: UserPublic | null;
  useLocalDemo?: boolean;
  onLocalDemoChange?: (next: boolean) => void;
  onRequireAuth?: () => void;
  onAuthExpired?: () => void;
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
    case "plan_generated":
      return (
        <span className="pd-badge pd-badge--approved" role="status">
          <BadgeCheck size={15} aria-hidden="true" />
          {status === "plan_generated" ? "Plan generated" : "Approved"}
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
  currentUser = null,
  useLocalDemo: controlledDemo,
  onLocalDemoChange,
  onRequireAuth,
  onAuthExpired,
  onOpenVisualPlan,
}) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Backend health & honest demo-mode toggle
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [internalDemo, setInternalDemo] = useState<boolean>(false);
  const useLocalDemo = controlledDemo ?? internalDemo;
  const setUseLocalDemo = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved =
        typeof next === "function" ? next(useLocalDemo) : next;
      if (onLocalDemoChange) {
        onLocalDemoChange(resolved);
      } else {
        setInternalDemo(resolved);
      }
    },
    [onLocalDemoChange, useLocalDemo]
  );

  // Patient linking & staff queue
  const [patientPhone, setPatientPhone] = useState("");
  const [patientName, setPatientName] = useState("");
  const [queueItems, setQueueItems] = useState<PrescriptionSummary[]>([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);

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

  const canVerify = currentUser
    ? hasPermission(currentUser, "prescriptions:verify")
    : true;
  const canApprove = currentUser
    ? hasPermission(currentUser, "prescriptions:approve")
    : true;

  const refreshQueue = useCallback(async () => {
    if (!currentUser && !useLocalDemo) {
      setQueueItems([]);
      return;
    }
    setIsLoadingQueue(true);
    try {
      const items = await listPrescriptions(useLocalDemo);
      setQueueItems(items);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        onAuthExpired?.();
      }
    } finally {
      setIsLoadingQueue(false);
    }
  }, [currentUser, onAuthExpired, useLocalDemo]);

  const refreshHealth = useCallback(async () => {
    const result = await checkBackendHealth();
    setBackendOnline(result.online);
    setBackendError(result.error || null);
    if (result.online) {
      setUseLocalDemo(false);
    }
  }, [setUseLocalDemo]);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  useEffect(() => {
    return () => {
      if (filePreviewUrl && filePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  const syncRecordIntoForm = useCallback((nextRecord: PrescriptionRecord) => {
    setRecord(nextRecord);
    if (nextRecord.patient_phone) {
      setPatientPhone(nextRecord.patient_phone);
    }
    if (nextRecord.patient_name) {
      setPatientName(nextRecord.patient_name);
    }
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
      nextRecord.status === "verified" ||
        nextRecord.status === "approved" ||
        nextRecord.status === "plan_generated"
    );
  }, []);

  const handleOpenFromQueue = async (summaryId: string) => {
    setActionError(null);
    setRejectionReasons([]);
    setStatusMessage(null);
    try {
      const loaded = await getPrescription(summaryId, useLocalDemo);
      setSelectedFile(null);
      setFilePreviewUrl(null);
      setUploadProgress(0);
      syncRecordIntoForm(loaded);
      setStatusMessage(
        `Loaded prescription ${loaded.id}${
          loaded.patient_phone ? ` for patient ${loaded.patient_phone}` : ""
        }.`
      );
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        onAuthExpired?.();
      }
      setActionError(
        err instanceof Error ? err.message : "Could not load prescription."
      );
    }
  };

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

      const activeDemo = Boolean(demoPresetKey) || useLocalDemo;
      if (!activeDemo && !currentUser) {
        setUploadError(
          "Please sign in as a Pharmacist or Caregiver from the top-right corner before uploading."
        );
        onRequireAuth?.();
        return;
      }

      const normalizedPatientPhone = patientPhone.replace(/\D/g, "");
      if (
        normalizedPatientPhone.length > 0 &&
        (normalizedPatientPhone.length < 10 || normalizedPatientPhone.length > 15)
      ) {
        setUploadError(
          "Patient phone number must be 10 to 15 digits (or leave blank if unknown)."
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

      resetWorkflowForNewFile();
      setIsUploading(true);
      setUploadProgress(5);

      try {
        const uploaded = await uploadPrescription(file, {
          useLocalDemo: activeDemo,
          demoPresetKey,
          patientPhone: normalizedPatientPhone || undefined,
          patientName: patientName.trim() || undefined,
          onProgress: (pct) => setUploadProgress(pct),
        });
        setRecord({
          id: uploaded.id,
          status: uploaded.status,
          version: uploaded.version ?? 1,
          extraction_mode: activeDemo ? "demo" : null,
          patient_phone:
            uploaded.patient_phone ?? (normalizedPatientPhone || null),
          patient_name: uploaded.patient_name ?? (patientName.trim() || null),
          medicines: [],
          warnings: [],
          approved_at: null,
        });
        void refreshQueue();
        setStatusMessage(
          `Prescription uploaded (ID: ${uploaded.id})${
            normalizedPatientPhone
              ? ` for patient ${normalizedPatientPhone}`
              : ""
          }. Ready to run extraction.`
        );
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 401) {
          onAuthExpired?.();
        }
        const message =
          err instanceof Error
            ? err.message
            : "Prescription upload failed. Please try again.";
        setUploadError(message);
      } finally {
        setIsUploading(false);
      }
    },
    [
      backendOnline,
      currentUser,
      filePreviewUrl,
      onAuthExpired,
      onRequireAuth,
      patientName,
      patientPhone,
      refreshQueue,
      resetWorkflowForNewFile,
      useLocalDemo,
    ]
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
      void refreshQueue();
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
          reviewer: currentUser?.name,
        },
        useLocalDemo
      );
      syncRecordIntoForm(updated);
      void refreshQueue();
      if (updated.status === "verified") {
        setStatusMessage(
          "Staff corrections and verification saved. Prescription is ready for pharmacist approval."
        );
      } else if (updated.status === "blocked") {
        setActionError(
          "Changes saved, but prescription remains blocked due to missing or unsupported mandatory fields."
        );
      } else {
        setStatusMessage(
          currentUser?.role === "caregiver"
            ? "Draft corrections saved. A Pharmacist can now review, verify, and approve this prescription."
            : "Corrections saved. Complete review confirmation when ready to verify."
        );
      }
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        onAuthExpired?.();
      }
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
        currentUser?.name
      );
      syncRecordIntoForm(approved);
      void refreshQueue();
      setStatusMessage(
        approved.patient_phone
          ? `Approved! Patient (${approved.patient_phone}) can now view these medicines and timings on the starting interface.`
          : "Backend confirmed clinical approval. Visual medication plan and package labels are now unlocked."
      );
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          onAuthExpired?.();
        }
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
    Boolean(record) &&
    canVerify &&
    record?.status !== "uploaded" &&
    record?.status !== "extracting" &&
    staffVerifiedCheck &&
    localSafety.blockingErrors.length === 0 &&
    !hasInvalidDoseInput &&
    !isSavingReview &&
    !isExtracting;

  const canRequestApproval =
    Boolean(record) &&
    canApprove &&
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
    if (record.status === "approved" || record.status === "plan_generated")
      return 6; // Continue
    if (record.status === "verified" && !hasUnsavedChanges) return 5; // Approve
    if (hasUnsavedChanges) return 3; // Correct
    if (staffVerifiedCheck && localSafety.blockingErrors.length === 0) return 4; // Verify
    return 2; // Review
  }, [hasUnsavedChanges, localSafety.blockingErrors.length, record, staffVerifiedCheck]);

  const journeySteps = [
    t.staffWorkflow.stepUpload,
    t.staffWorkflow.stepExtract,
    t.staffWorkflow.stepReview,
    t.staffWorkflow.stepEdit,
    t.staffWorkflow.stepVerify,
    t.staffWorkflow.stepApprove,
    t.staffWorkflow.stepVisualPlan,
  ];

  const timeOfDayOptions: { value: TimeOfDay; label: string }[] = [
    { value: "morning", label: t.common.morning },
    { value: "midday", label: t.common.midday },
    { value: "evening", label: t.common.evening },
    { value: "bedtime", label: t.common.bedtime },
  ];

  const foodRelationOptions: { value: FoodRelation; label: string }[] = [
    { value: "unknown", label: t.common.checkFoodTiming },
    { value: "before", label: t.common.beforeFood },
    { value: "with", label: t.common.withFood },
    { value: "after", label: t.common.afterFood },
    { value: "none", label: t.common.noFoodRequirement },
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
              <h1 className="pd-brand-title">{t.staffWorkflow.topbarTitle}</h1>
              <p className="pd-brand-sub">{t.staffWorkflow.topbarSub}</p>
            </div>
          </div>
          <div className="pd-topbar-badges">
            {record && <StatusBadge status={record.status} />}
            <ExtractionModeBadge mode={record?.extraction_mode ?? null} />
          </div>
        </div>
      </header>

      <main className="pd-main">
        {/* RBAC Role Banner */}
        {!currentUser && !useLocalDemo ? (
          <section className="pd-alert pd-alert--warning" aria-label="Staff sign-in required">
            <LogIn size={18} aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <strong>{t.staffWorkflow.signInRequiredTitle}</strong>{" "}
              {t.staffWorkflow.signInRequiredBody}
            </div>
            {onRequireAuth && (
              <button
                type="button"
                className="pd-btn pd-btn--navy pd-btn--sm"
                onClick={onRequireAuth}
              >
                <LogIn size={14} aria-hidden="true" />
                {t.staffWorkflow.signInSignUpBtn}
              </button>
            )}
          </section>
        ) : currentUser ? (
          <section
            className={`pd-alert ${
              currentUser.role === "pharmacist"
                ? "pd-alert--info"
                : "pd-alert--warning"
            }`}
            aria-label="Active staff role"
          >
            {currentUser.role === "pharmacist" ? (
              <ShieldCheck size={18} aria-hidden="true" />
            ) : (
              <HeartHandshake size={18} aria-hidden="true" />
            )}
            <div>
              <strong>
                {t.staffWorkflow.signedInAs} {currentUser.name} (
                {currentUser.role === "pharmacist"
                  ? t.common.pharmacist
                  : t.common.caregiver}
                )
              </strong>
              {" — "}
              {currentUser.role === "pharmacist"
                ? t.staffWorkflow.pharmacistPerms
                : t.staffWorkflow.caregiverPerms}
            </div>
          </section>
        ) : null}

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
                <strong>{t.staffWorkflow.checkingBackend}</strong>
              )}
              {backendOnline === true && (
                <>
                  <strong>{t.staffWorkflow.backendConnected}</strong> —{" "}
                  {t.staffWorkflow.backendRoutesTo}
                </>
              )}
              {backendOnline === false && (
                <>
                  <strong>{t.staffWorkflow.backendOffline}</strong> (
                  {backendError || "unreachable"}).{" "}
                  {useLocalDemo
                    ? t.staffWorkflow.localDemoActive
                    : t.staffWorkflow.startBackendHint}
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
              {t.staffWorkflow.retryBackend}
            </button>
            {backendOnline === false && (
              <button
                type="button"
                className="pd-btn pd-btn--navy pd-btn--sm"
                onClick={() => setUseLocalDemo((v) => !v)}
              >
                <FlaskConical size={14} aria-hidden="true" />
                {useLocalDemo
                  ? t.staffWorkflow.disableDemoMode
                  : t.staffWorkflow.enableDemoMode}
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
                  {t.staffWorkflow.uploadCardTitle}
                </h2>
                {selectedFile && (
                  <span className="pd-muted">{formatBytes(selectedFile.size)}</span>
                )}
              </div>

              <div className="pd-patient-fields">
                <div className="pd-field">
                  <label className="pd-label" htmlFor="staff-patient-phone">
                    <Phone
                      size={13}
                      style={{ verticalAlign: "-2px", marginRight: "4px" }}
                      aria-hidden="true"
                    />
                    {t.staffWorkflow.patientPhoneLabel}
                  </label>
                  <input
                    id="staff-patient-phone"
                    type="tel"
                    inputMode="numeric"
                    className="pd-input"
                    placeholder={t.staffWorkflow.patientPhonePlaceholder}
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                  />
                  <span className="pd-field-hint">
                    {t.staffWorkflow.patientPhoneHint}
                  </span>
                </div>
                <div className="pd-field">
                  <label className="pd-label" htmlFor="staff-patient-name">
                    {t.staffWorkflow.patientNameLabel}
                  </label>
                  <input
                    id="staff-patient-name"
                    type="text"
                    className="pd-input"
                    placeholder={t.staffWorkflow.patientNamePlaceholder}
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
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
                <strong>{t.staffWorkflow.dropzonePrompt}</strong>
                <span className="pd-muted">
                  {t.staffWorkflow.dropzoneFormats}
                </span>
                <span className="pd-btn pd-btn--outline pd-btn--sm">
                  {t.staffWorkflow.browseFiles}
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
                    {t.staffWorkflow.extracting}
                  </>
                ) : (
                  <>
                    <Sparkles size={17} aria-hidden="true" />
                    {t.staffWorkflow.runExtraction}
                  </>
                )}
              </button>
            </section>

            {/* Staff Queue: Load caregiver drafts or existing records */}
            {(currentUser || useLocalDemo) && (
              <section className="pd-card" aria-labelledby="queue-heading">
                <div className="pd-card-header">
                  <h2 id="queue-heading" className="pd-card-title">
                    <ListChecks size={18} aria-hidden="true" />
                    {t.staffWorkflow.savedPrescriptionsTitle} ({queueItems.length})
                  </h2>
                  <button
                    type="button"
                    className="pd-btn pd-btn--outline pd-btn--sm"
                    disabled={isLoadingQueue}
                    onClick={() => void refreshQueue()}
                  >
                    <RefreshCw
                      size={14}
                      className={isLoadingQueue ? "pd-spin" : ""}
                      aria-hidden="true"
                    />
                    {t.staffWorkflow.refreshList}
                  </button>
                </div>
                {queueItems.length === 0 ? (
                  <p className="pd-muted">
                    {t.staffWorkflow.noSavedPrescriptions}
                  </p>
                ) : (
                  <div className="pd-queue-list">
                    {queueItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`pd-queue-item ${
                          record?.id === item.id ? "pd-queue-item--active" : ""
                        }`}
                        onClick={() => void handleOpenFromQueue(item.id)}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: "#12304A" }}>
                            {item.patient_phone
                              ? `Patient: ${item.patient_phone}${
                                  item.patient_name
                                    ? ` (${item.patient_name})`
                                    : ""
                                }`
                              : `Rx ${item.id.slice(0, 8)}`}
                          </div>
                          <div className="pd-muted" style={{ fontSize: "0.78rem" }}>
                            {item.medicines_count}{" "}
                            {item.medicines_count === 1
                              ? "medicine"
                              : "medicines"}
                            {item.reviewed_by
                              ? ` • Draft by ${item.reviewed_by}`
                              : ""}
                          </div>
                        </div>
                        <StatusBadge status={item.status} />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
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
                  {t.staffWorkflow.reviewSectionTitle}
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
                      {t.staffWorkflow.addMedicine}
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
                                        {timeOfDayOptions.map((opt) => (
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
                                        {foodRelationOptions.map((opt) => (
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

                    {!canVerify && (
                      <div className="pd-alert pd-alert--warning">
                        <HeartHandshake size={18} aria-hidden="true" />
                        <div>
                          <strong>Caregiver RBAC Limit:</strong> You can save
                          draft tablet corrections, but only a{" "}
                          <strong>Pharmacist</strong> can verify and approve
                          prescriptions for patients.
                        </div>
                      </div>
                    )}

                    <label className="pd-verify-check">
                      <input
                        type="checkbox"
                        className="pd-checkbox"
                        checked={staffVerifiedCheck}
                        disabled={
                          !canVerify || localSafety.blockingErrors.length > 0
                        }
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
                            : t.staffWorkflow.saveDraft}
                        </button>
                        <button
                          type="button"
                          className="pd-btn pd-btn--navy"
                          disabled={!canVerifyAndSave}
                          title={
                            !canVerify
                              ? "Pharmacist role required to verify"
                              : undefined
                          }
                          onClick={() => void handleSaveReview(true)}
                        >
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {isSavingReview
                            ? "Verifying…"
                            : canVerify
                            ? t.staffWorkflow.verifyPlan
                            : "Verify (Pharmacist Only)"}
                        </button>
                      </div>

                      <button
                        type="button"
                        className="pd-btn pd-btn--primary"
                        disabled={!canRequestApproval}
                        title={
                          !canApprove
                            ? "Pharmacist role required to approve"
                            : undefined
                        }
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
                            {canApprove
                              ? t.staffWorkflow.approvePlan
                              : "Approve (Pharmacist Only)"}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </section>
              )}

            {/* Step 7: Continue to Visual Plan & Package Labels */}
            {(record?.status === "approved" ||
              record?.status === "plan_generated") &&
              !hasUnsavedChanges && (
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
                  {record.patient_phone
                    ? ` Patient ${record.patient_phone} can now see their medicines and timings on the starting interface.`
                    : " Continue to the patient visual plan workflow to generate the text-free medication plan and package labels."}
                </p>
                <button
                  type="button"
                  className="pd-btn pd-btn--primary"
                  onClick={() => onOpenVisualPlan?.(record)}
                >
                  {t.staffWorkflow.openVisualPlanBtn}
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
