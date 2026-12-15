import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Package,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Sun,
  UserCheck,
  Utensils,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { useLanguage, type AppTranslations } from "../i18n";
import { submitComprehensionResult } from "./comprehensionApi";
import {
  FoodRelationSvg,
  MedicineUnitSvg,
  PackageCardVisual,
  PackageMarkerSvg,
  RepeatedDoseUnits,
  TimeOfDaySvg,
} from "./pictograms";
import type {
  ComprehensionSessionState,
  ComprehensionSubmitResponse,
  ComprehensionTaskKey,
  ExplicitFoodRelation,
  PrescriptionRecord,
  StaffAssistanceRecord,
  TimeOfDay,
  VisualPlanIdentityInput,
  VisualPlanRow,
  VoiceLanguage,
} from "./types";
import {
  buildComprehensionSubmitPayload,
  buildVisualPlanRows,
  buildWholeUnitOptions,
  createInitialSessionState,
  doTimeSelectionsMatch,
} from "./visualPlanIdentity";
import {
  buildApprovedPlanSpeechText,
  createVoiceTtsProvider,
  type VoiceAudioSource,
  type VoiceAvailability,
  type VoicePlaybackStatus,
  type VoiceTtsProvider,
} from "./voiceSupport";
import "./PatientIndependentUse.css";

export interface PatientIndependentUseProps {
  prescription: PrescriptionRecord;
  /** Optional visual identity bundle owned by Member 4 (VisualMedicationPlan.tsx). */
  visualPlan?: VisualPlanIdentityInput;
  /** Optional injectable TTS provider (defaults to isolated browser speech synthesis). */
  ttsProvider?: VoiceTtsProvider;
  onBackToStaff?: () => void;
  onBackToVisualPlan?: () => void;
}

type ActivePanel = "patient" | "staff_summary";
type TeachBackStep = ComprehensionTaskKey | "complete";

const TIME_CHOICES: TimeOfDay[] = ["morning", "midday", "evening", "bedtime"];
const FOOD_CHOICES: ExplicitFoodRelation[] = ["before", "with", "after"];

function formatDurationSeconds(ms: number | null): string {
  if (ms === null || ms < 0) return "In progress";
  const seconds = Math.round(ms / 100) / 10;
  return `${seconds.toFixed(1)} s`;
}

function formatTaskName(
  task: ComprehensionTaskKey,
  t: AppTranslations
): string {
  switch (task) {
    case "medicine_match":
      return t.patientGuide.taskMedicineMatch;
    case "quantity":
      return t.patientGuide.taskQuantity;
    case "timing":
      return t.patientGuide.taskTiming;
    case "food_relation":
      return t.patientGuide.taskFoodRelation;
  }
}

export const PatientIndependentUse: React.FC<PatientIndependentUseProps> = ({
  prescription,
  visualPlan,
  ttsProvider: injectedTtsProvider,
  onBackToStaff,
  onBackToVisualPlan,
}) => {
  const { t, voiceLanguage } = useLanguage();
  const tts = useMemo(
    () => injectedTtsProvider ?? createVoiceTtsProvider(),
    [injectedTtsProvider]
  );

  const visualRows = useMemo(
    () => buildVisualPlanRows(prescription, visualPlan),
    [prescription, visualPlan]
  );

  const anyRowHasFoodRelation = useMemo(
    () => visualRows.some((row) => row.food_relation !== null),
    [visualRows]
  );

  const [activePanel, setActivePanel] = useState<ActivePanel>("patient");
  const [purePatientMode, setPurePatientMode] = useState<boolean>(false);
  const [targetIndex, setTargetIndex] = useState<number>(0);

  const safeTargetIndex =
    visualRows.length > 0 ? Math.min(targetIndex, visualRows.length - 1) : 0;
  const targetRow: VisualPlanRow | null = visualRows[safeTargetIndex] ?? null;
  const targetMed = useMemo(
    () =>
      prescription.medicines.find(
        (m) => m.medicine_id === targetRow?.medicine_id
      ) ?? null,
    [prescription.medicines, targetRow]
  );

  const [session, setSession] = useState<ComprehensionSessionState | null>(() =>
    targetRow
      ? createInitialSessionState(prescription, targetRow, visualPlan)
      : null
  );

  const [currentStep, setCurrentStep] = useState<TeachBackStep>("medicine_match");
  const [stepFeedback, setStepFeedback] = useState<"none" | "matched" | "retry">(
    "none"
  );
  const [lastSelectedChoice, setLastSelectedChoice] = useState<string | null>(null);
  const [multiTimeDraft, setMultiTimeDraft] = useState<TimeOfDay[]>([]);
  const [assistanceNoteInput, setAssistanceNoteInput] = useState<string>("");

  // Optional voice playback state
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>(voiceLanguage);
  const [voiceStatus, setVoiceStatus] = useState<VoicePlaybackStatus>("idle");
  const [voiceSource, setVoiceSource] = useState<VoiceAudioSource>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [, setVoiceCatalogTick] = useState<number>(0);

  useEffect(() => {
    tts.stop();
    setVoiceStatus("idle");
    setVoiceSource(null);
    setVoiceError(null);
    setVoiceLang(voiceLanguage);
  }, [voiceLanguage, tts]);

  // Backend submission state (Member 2 POST /api/comprehension/submit)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitReceipt, setSubmitReceipt] =
    useState<ComprehensionSubmitResponse | null>(null);

  const advanceTimerRef = useRef<number | null>(null);
  const lastPrescriptionKeyRef = useRef<string>(
    `${prescription.id}:${prescription.approved_at ?? ""}`
  );
  const activeSessionIdRef = useRef<string | null>(
    session?.demo_session_id ?? null
  );
  activeSessionIdRef.current = session?.demo_session_id ?? null;

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = tts.subscribeVoicesChanged(() => {
      setVoiceCatalogTick((t) => t + 1);
    });
    return () => {
      unsubscribe();
      tts.stop();
      clearAdvanceTimer();
    };
  }, [tts, clearAdvanceTimer]);

  const voiceAvailability: VoiceAvailability = tts.getAvailability(voiceLang);

  const startFreshSession = useCallback(
    (nextIndex: number) => {
      clearAdvanceTimer();
      tts.stop();
      setVoiceStatus("idle");
      setVoiceError(null);
      setTargetIndex(nextIndex);
      const nextRow = visualRows[nextIndex];
      if (nextRow) {
        setSession(createInitialSessionState(prescription, nextRow, visualPlan));
      } else {
        setSession(null);
      }
      setCurrentStep("medicine_match");
      setStepFeedback("none");
      setLastSelectedChoice(null);
      setMultiTimeDraft([]);
      setIsSubmitting(false);
      setSubmitError(null);
      setSubmitReceipt(null);
    },
    [clearAdvanceTimer, prescription, tts, visualPlan, visualRows]
  );

  // Re-initialize only when the approved prescription changes after mount
  useEffect(() => {
    const nextKey = `${prescription.id}:${prescription.approved_at ?? ""}`;
    if (lastPrescriptionKeyRef.current !== nextKey) {
      lastPrescriptionKeyRef.current = nextKey;
      startFreshSession(0);
    }
  }, [prescription.id, prescription.approved_at, startFreshSession]);

  const orderedSteps = useMemo<ComprehensionTaskKey[]>(() => {
    const base: ComprehensionTaskKey[] = ["medicine_match", "quantity", "timing"];
    if (targetRow?.food_relation !== null && targetRow?.food_relation !== undefined) {
      base.push("food_relation");
    }
    return base;
  }, [targetRow]);

  const getNextStepAfter = useCallback(
    (step: ComprehensionTaskKey): TeachBackStep => {
      const idx = orderedSteps.indexOf(step);
      if (idx === -1 || idx >= orderedSteps.length - 1) {
        return "complete";
      }
      return orderedSteps[idx + 1];
    },
    [orderedSteps]
  );

  const scheduleStepAdvance = useCallback(
    (completedStep: ComprehensionTaskKey) => {
      clearAdvanceTimer();
      const next = getNextStepAfter(completedStep);
      advanceTimerRef.current = window.setTimeout(() => {
        setCurrentStep(next);
        setStepFeedback("none");
        setLastSelectedChoice(null);
        setMultiTimeDraft([]);
        if (next === "complete") {
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  completed_at_ms: prev.completed_at_ms ?? Date.now(),
                }
              : prev
          );
        }
      }, 650);
    },
    [clearAdvanceTimer, getNextStepAfter]
  );

  // Task 1: Which medicine?
  const handleSelectMedicineMarker = (selectedMedicineId: string) => {
    if (!targetRow || !session || currentStep !== "medicine_match") return;
    const isCorrect = selectedMedicineId === targetRow.medicine_id;
    const nowIso = new Date().toISOString();

    setSession((prev) => {
      if (!prev || prev.medicine_match.attempted) return prev;
      return {
        ...prev,
        medicine_match: {
          ...prev.medicine_match,
          attempted: true,
          correct: isCorrect,
          first_attempt_value: selectedMedicineId,
          recorded_at: nowIso,
        },
      };
    });

    setLastSelectedChoice(selectedMedicineId);
    if (isCorrect) {
      setStepFeedback("matched");
      scheduleStepAdvance("medicine_match");
    } else {
      setStepFeedback("retry");
    }
  };

  // Task 2: How much?
  const handleSelectQuantity = (selectedUnits: number) => {
    if (!targetRow || !session || currentStep !== "quantity") return;
    const isCorrect = selectedUnits === targetRow.dose_units;
    const nowIso = new Date().toISOString();

    setSession((prev) => {
      if (!prev || prev.quantity.attempted) return prev;
      return {
        ...prev,
        quantity: {
          ...prev.quantity,
          attempted: true,
          correct: isCorrect,
          first_attempt_value: selectedUnits,
          recorded_at: nowIso,
        },
      };
    });

    setLastSelectedChoice(String(selectedUnits));
    if (isCorrect) {
      setStepFeedback("matched");
      scheduleStepAdvance("quantity");
    } else {
      setStepFeedback("retry");
    }
  };

  // Task 3: When?
  const submitTimingSelection = (selectedTimes: TimeOfDay[]) => {
    if (!targetRow || !session || currentStep !== "timing") return;
    const isCorrect = doTimeSelectionsMatch(selectedTimes, targetRow.times_of_day);
    const nowIso = new Date().toISOString();

    setSession((prev) => {
      if (!prev || prev.timing.attempted) return prev;
      return {
        ...prev,
        timing: {
          ...prev.timing,
          attempted: true,
          correct: isCorrect,
          first_attempt_value: [...selectedTimes],
          recorded_at: nowIso,
        },
      };
    });

    setLastSelectedChoice(selectedTimes.join(","));
    if (isCorrect) {
      setStepFeedback("matched");
      scheduleStepAdvance("timing");
    } else {
      setStepFeedback("retry");
    }
  };

  const handleTimeCardTap = (time: TimeOfDay) => {
    if (!targetRow || currentStep !== "timing" || stepFeedback === "matched") {
      return;
    }

    if (targetRow.times_of_day.length === 1) {
      submitTimingSelection([time]);
      return;
    }

    setStepFeedback("none");
    setMultiTimeDraft((prev) =>
      prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time]
    );
  };

  // Task 4: Food relation (only when explicitly present)
  const handleSelectFoodRelation = (relation: ExplicitFoodRelation) => {
    if (
      !targetRow ||
      !targetRow.food_relation ||
      !session ||
      currentStep !== "food_relation"
    ) {
      return;
    }
    const isCorrect = relation === targetRow.food_relation;
    const nowIso = new Date().toISOString();

    setSession((prev) => {
      if (!prev || prev.food_relation.attempted) return prev;
      return {
        ...prev,
        food_relation: {
          ...prev.food_relation,
          attempted: true,
          correct: isCorrect,
          first_attempt_value: relation,
          recorded_at: nowIso,
        },
      };
    });

    setLastSelectedChoice(relation);
    if (isCorrect) {
      setStepFeedback("matched");
      scheduleStepAdvance("food_relation");
    } else {
      setStepFeedback("retry");
    }
  };

  // Staff records explanation separately without overwriting first attempt
  const handleRecordStaffAssistance = () => {
    if (!session || currentStep === "complete") return;
    const task = currentStep;
    const taskObservation = session[task];
    const timing: StaffAssistanceRecord["timing"] = taskObservation.attempted
      ? "after_first_attempt"
      : "before_first_attempt";

    const newEvent: StaffAssistanceRecord = {
      id: `assist-${Date.now().toString(36)}`,
      task,
      timing,
      note:
        assistanceNoteInput.trim() ||
        "Staff explained symbol meaning to participant.",
      recorded_at: new Date().toISOString(),
    };

    setSession((prev) =>
      prev
        ? {
            ...prev,
            staff_assistance_used: true,
            staff_assistance_events: [...prev.staff_assistance_events, newEvent],
          }
        : prev
    );
    setAssistanceNoteInput("");
  };

  // Staff marks current task as unable to complete so session can still progress
  const handleMarkUnableToComplete = () => {
    if (!session || currentStep === "complete") return;
    clearAdvanceTimer();
    const task = currentStep;
    const next = getNextStepAfter(task);
    const nowIso = new Date().toISOString();

    setSession((prev) => {
      if (!prev) return prev;
      const updatedTask = {
        ...prev[task],
        could_not_complete: true,
        recorded_at: prev[task].recorded_at ?? nowIso,
      };
      return {
        ...prev,
        [task]: updatedTask,
        completed_at_ms:
          next === "complete" ? prev.completed_at_ms ?? Date.now() : prev.completed_at_ms,
      };
    });

    setCurrentStep(next);
    setStepFeedback("none");
    setLastSelectedChoice(null);
    setMultiTimeDraft([]);
  };

  // Optional Voice Support Controls
  const spokenText = useMemo(() => {
    if (!targetRow) return "";
    return buildApprovedPlanSpeechText(
      prescription,
      voiceLang,
      targetRow.medicine_id
    );
  }, [prescription, targetRow, voiceLang]);

  const handleVoicePlayOrReplay = (forceRestart = false) => {
    if (!spokenText) return;
    setVoiceError(null);

    if (!forceRestart && voiceStatus === "paused" && tts.resume()) {
      setVoiceStatus("playing");
      return;
    }

    setSession((prev) => {
      if (!prev) return prev;
      const langs = prev.voice_languages_used.includes(voiceLang)
        ? prev.voice_languages_used
        : [...prev.voice_languages_used, voiceLang];
      return {
        ...prev,
        voice_support_used: true,
        voice_languages_used: langs,
      };
    });

    tts.speak(spokenText, voiceLang, {
      onSource: (src) => setVoiceSource(src),
      onStart: () => setVoiceStatus("playing"),
      onEnd: () => setVoiceStatus("idle"),
      onPause: () => setVoiceStatus("paused"),
      onResume: () => setVoiceStatus("playing"),
      onError: (msg) => {
        setVoiceStatus("error");
        setVoiceError(msg);
      },
    });
  };

  const handleVoicePause = () => {
    tts.pause();
    setVoiceStatus("paused");
  };

  const handleVoiceStop = () => {
    tts.stop();
    setVoiceStatus("idle");
    setVoiceSource(null);
  };

  const handleLanguageChange = (lang: VoiceLanguage) => {
    tts.stop();
    setVoiceStatus("idle");
    setVoiceSource(null);
    setVoiceError(null);
    setVoiceLang(lang);
  };

  // Submit to Member 2 endpoint
  const submitPayload = useMemo(
    () => (session ? buildComprehensionSubmitPayload(session) : null),
    [session]
  );

  const handleSubmitObservation = async () => {
    if (!submitPayload) return;
    const submittedSessionId = submitPayload.demo_session_id;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const response = await submitComprehensionResult(submitPayload);
      if (activeSessionIdRef.current !== submittedSessionId) return;
      setSubmitReceipt(response);
    } catch (err) {
      if (activeSessionIdRef.current !== submittedSessionId) return;
      setSubmitReceipt(null);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to save comprehension result to backend."
      );
    } finally {
      if (activeSessionIdRef.current === submittedSessionId) {
        setIsSubmitting(false);
      }
    }
  };

  // Safety guard: only approved prescriptions with valid whole-unit medicines can be demonstrated
  if (
    (prescription.status !== "approved" &&
      prescription.status !== "plan_generated") ||
    visualRows.length === 0 ||
    !targetRow ||
    !session
  ) {
    return (
      <div className="pg-root">
        <header className="pg-topbar">
          <div className="pg-topbar-inner">
            <div className="pg-brand">
              <div className="pg-brand-icon" aria-hidden="true">
                <UserCheck size={20} />
              </div>
              <div>
                <h1 className="pg-brand-title">{t.patientGuide.guardBrandTitle}</h1>
                <p className="pg-brand-sub">{t.patientGuide.guardBrandSub}</p>
              </div>
            </div>
            {onBackToStaff && (
              <button
                type="button"
                className="pg-btn pg-btn--light pg-btn--sm"
                onClick={onBackToStaff}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                {t.patientGuide.backToStaffWorkflow}
              </button>
            )}
          </div>
        </header>
        <main className="pg-main">
          <div className="pg-alert pg-alert--error">
            <ShieldAlert size={20} aria-hidden="true" />
            <div>
              <strong>{t.patientGuide.approvedRequiredTitle}</strong>{" "}
              {t.patientGuide.approvedRequiredBody}{" "}
              {t.patientGuide.currentStatus}{" "}
              <code>{prescription.status}</code>.
            </div>
          </div>
        </main>
      </div>
    );
  }

  const quantityOptions = buildWholeUnitOptions(targetRow.dose_units);

  const renderVisualStepperIcon = (step: ComprehensionTaskKey) => {
    switch (step) {
      case "medicine_match":
        return <Package size={22} aria-hidden="true" />;
      case "quantity":
        return <MedicineUnitSvg unit={targetRow.dose_unit} size={24} />;
      case "timing":
        return <Sun size={22} aria-hidden="true" />;
      case "food_relation":
        return <Utensils size={22} aria-hidden="true" />;
    }
  };

  return (
    <div className="pg-root">
      {!purePatientMode && (
        <header className="pg-topbar">
          <div className="pg-topbar-inner">
            <div className="pg-brand">
              <div className="pg-brand-icon" aria-hidden="true">
                <UserCheck size={20} />
              </div>
              <div>
                <h1 className="pg-brand-title">{t.patientGuide.topbarTitle}</h1>
                <p className="pg-brand-sub">{t.patientGuide.topbarSub}</p>
              </div>
            </div>
            <div className="pg-topbar-actions">
              {onBackToVisualPlan && (
                <button
                  type="button"
                  className="pg-btn pg-btn--light pg-btn--sm"
                  onClick={onBackToVisualPlan}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  {t.patientGuide.visualPlanHandoff}
                </button>
              )}
              {onBackToStaff && (
                <button
                  type="button"
                  className="pg-btn pg-btn--light pg-btn--sm"
                  onClick={onBackToStaff}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  {t.patientGuide.staffWorkflowBtn}
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <main className={`pg-main ${purePatientMode ? "pg-main--pure" : ""}`}>
        {purePatientMode ? (
          <div className="pg-pure-exit-bar">
            <button
              type="button"
              className="pg-btn pg-btn--outline pg-btn--sm"
              onClick={() => setPurePatientMode(false)}
              aria-label="Show staff controls and summary"
            >
              <Eye size={15} aria-hidden="true" />
              {t.patientGuide.showStaffView}
            </button>
          </div>
        ) : (
          <>
            {/* Navigation between Text-Free Patient View & Separate Staff Summary */}
            <div className="pg-tabs-bar">
              <div className="pg-tabs" role="tablist" aria-label="Workspace mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activePanel === "patient"}
                  className={`pg-tab ${
                    activePanel === "patient" ? "pg-tab--active" : ""
                  }`}
                  onClick={() => setActivePanel("patient")}
                >
                  <Eye size={16} aria-hidden="true" />
                  {t.patientGuide.patientTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activePanel === "staff_summary"}
                  className={`pg-tab ${
                    activePanel === "staff_summary" ? "pg-tab--active" : ""
                  }`}
                  onClick={() => setActivePanel("staff_summary")}
                >
                  <ClipboardList size={16} aria-hidden="true" />
                  {t.patientGuide.staffTab}
                </button>
              </div>

              <button
                type="button"
                className="pg-btn pg-btn--outline pg-btn--sm"
                onClick={() => {
                  setActivePanel("patient");
                  setPurePatientMode(true);
                }}
              >
                <EyeOff size={15} aria-hidden="true" />
                {t.patientGuide.hideStaffChrome}
              </button>
            </div>

            {/* Staff Facilitator Controls (kept separate from text-free patient canvas) */}
            {activePanel === "patient" && (
              <section
                className="pg-facilitator-bar"
                aria-label="Staff demonstration facilitator controls"
              >
                <div className="pg-facilitator-row">
                  <div className="pg-facilitator-meta">
                    <strong>{t.patientGuide.facilitatorControls}</strong>
                    <label htmlFor="pg-med-select">
                      {t.patientGuide.targetPackage} ({safeTargetIndex + 1} /{" "}
                      {visualRows.length}):
                    </label>
                    <select
                      id="pg-med-select"
                      className="pg-select"
                      value={safeTargetIndex}
                      onChange={(e) => startFreshSession(Number(e.target.value))}
                    >
                      {visualRows.map((row, idx) => {
                        const med = prescription.medicines.find(
                          (m) => m.medicine_id === row.medicine_id
                        );
                        return (
                          <option key={row.medicine_id} value={idx}>
                            {t.patientGuide.rowPrefix} {idx + 1}:{" "}
                            {med?.medicine_name || row.medicine_id}{" "}
                            {med?.strength ? `(${med.strength})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="pg-facilitator-controls">
                    <button
                      type="button"
                      className="pg-btn pg-btn--amber pg-btn--sm"
                      disabled={currentStep === "complete"}
                      onClick={handleMarkUnableToComplete}
                    >
                      <XCircle size={15} aria-hidden="true" />
                      {t.patientGuide.markUnable}
                    </button>
                    <button
                      type="button"
                      className="pg-btn pg-btn--outline pg-btn--sm"
                      onClick={() => startFreshSession(safeTargetIndex)}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                      {t.patientGuide.resetObservation}
                    </button>
                  </div>
                </div>

                <div className="pg-facilitator-row">
                  <div className="pg-facilitator-controls">
                    <input
                      type="text"
                      className="pg-input"
                      value={assistanceNoteInput}
                      onChange={(e) => setAssistanceNoteInput(e.target.value)}
                      placeholder={t.patientGuide.assistancePlaceholder}
                      aria-label={t.patientGuide.assistancePlaceholder}
                    />
                    <button
                      type="button"
                      className="pg-btn pg-btn--navy pg-btn--sm"
                      disabled={currentStep === "complete"}
                      onClick={handleRecordStaffAssistance}
                    >
                      <HelpCircle size={15} aria-hidden="true" />
                      {t.patientGuide.recordExplanation} (
                      {session.staff_assistance_events.length})
                    </button>
                  </div>
                  <span style={{ fontSize: "0.82rem", color: "#486581" }}>
                    {t.patientGuide.doNotCoachHint}
                  </span>
                </div>
              </section>
            )}
          </>
        )}

        {/* PATIENT VIEW: Completely Text-Free Chart + Visual-Only Teach-Back */}
        {(activePanel === "patient" || purePatientMode) && (
          <div className="pg-patient-stage">
            {/* 1. Approved Text-Free Visual Medication Plan */}
            <section
              className="pg-visual-card"
              aria-label="Approved visual medication plan"
            >
              <div className="pg-chart-grid">
                {visualRows.map((row) => (
                  <div
                    key={row.medicine_id}
                    className={`pg-chart-row ${
                      stepFeedback === "retry" &&
                      row.medicine_id === targetRow.medicine_id
                        ? "pg-chart-row--pulse"
                        : ""
                    }`}
                  >
                    <div className="pg-chart-cell">
                      <PackageMarkerSvg marker={row.marker} size={62} />
                    </div>

                    <div className="pg-chart-cell pg-chart-cell--doses">
                      <RepeatedDoseUnits
                        units={row.dose_units}
                        unitType={row.dose_unit}
                        iconSize={36}
                      />
                    </div>

                    <div className="pg-chart-cell">
                      {row.times_of_day.map((time) => (
                        <TimeOfDaySvg key={time} time={time} size={56} />
                      ))}
                    </div>

                    {anyRowHasFoodRelation && (
                      <div className="pg-chart-cell">
                        {row.food_relation ? (
                          <FoodRelationSvg relation={row.food_relation} size={52} />
                        ) : (
                          <span className="pg-chart-food-empty" aria-hidden="true" />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Visual-Only "Can You Follow This Plan?" Teach-Back Flow */}
            <section
              className="pg-teachback-card"
              aria-label="Visual comprehension check"
            >
              {/* Visual-only step indicator (no numbers, no words) */}
              <div className="pg-visual-stepper" aria-hidden="true">
                {orderedSteps.map((step, idx) => {
                  const obs = session[step];
                  const isDone = obs.attempted && obs.correct && currentStep !== step;
                  const isSkipped = obs.could_not_complete;
                  const isActive = currentStep === step;

                  let nodeClass = "pg-visual-step-node";
                  if (isActive) nodeClass += " pg-visual-step-node--active";
                  else if (isSkipped) nodeClass += " pg-visual-step-node--skipped";
                  else if (isDone || currentStep === "complete")
                    nodeClass += " pg-visual-step-node--done";

                  return (
                    <React.Fragment key={step}>
                      <div className={nodeClass}>
                        {isDone ? (
                          <Check size={22} />
                        ) : isSkipped ? (
                          <XCircle size={22} />
                        ) : (
                          renderVisualStepperIcon(step)
                        )}
                      </div>
                      {idx < orderedSteps.length - 1 && (
                        <div
                          className={`pg-visual-step-connector ${
                            isDone || currentStep === "complete"
                              ? "pg-visual-step-connector--done"
                              : ""
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* TASK 1: WHICH MEDICINE? (Package-to-chart matching) */}
              {currentStep === "medicine_match" && (
                <>
                  <div className="pg-prompt-stage" aria-hidden="true">
                    <PackageCardVisual
                      marker={targetRow.marker}
                      unitType={targetRow.dose_unit}
                    />
                    <ArrowRight size={36} color="#12304A" />
                    <div
                      className={`pg-target-slot ${
                        stepFeedback === "matched"
                          ? "pg-target-slot--matched"
                          : stepFeedback === "retry"
                            ? "pg-target-slot--retry"
                            : ""
                      }`}
                    >
                      {stepFeedback === "matched" ? (
                        <PackageMarkerSvg marker={targetRow.marker} size={62} />
                      ) : stepFeedback === "retry" ? (
                        <XCircle size={38} />
                      ) : (
                        <HelpCircle size={38} />
                      )}
                    </div>
                  </div>

                  <div className="pg-options-grid">
                    {visualRows.map((row, idx) => {
                      const isThisChoice = lastSelectedChoice === row.medicine_id;
                      const cardClass = [
                        "pg-option-card",
                        isThisChoice && stepFeedback === "matched"
                          ? "pg-option-card--correct"
                          : "",
                        isThisChoice && stepFeedback === "retry"
                          ? "pg-option-card--wrong"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <button
                          key={row.medicine_id}
                          type="button"
                          className={cardClass}
                          disabled={stepFeedback === "matched"}
                          aria-label={`Select chart marker option ${idx + 1}`}
                          onClick={() =>
                            handleSelectMedicineMarker(row.medicine_id)
                          }
                        >
                          <PackageMarkerSvg marker={row.marker} size={74} />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* TASK 2: HOW MUCH? (Whole-unit repeated pictograms) */}
              {currentStep === "quantity" && (
                <>
                  <div className="pg-prompt-stage" aria-hidden="true">
                    <PackageMarkerSvg marker={targetRow.marker} size={68} />
                    <ArrowRight size={36} color="#12304A" />
                    <div
                      className={`pg-target-slot ${
                        stepFeedback === "matched"
                          ? "pg-target-slot--matched"
                          : stepFeedback === "retry"
                            ? "pg-target-slot--retry"
                            : ""
                      }`}
                    >
                      {stepFeedback === "matched" ? (
                        <CheckCircle2 size={40} />
                      ) : stepFeedback === "retry" ? (
                        <XCircle size={38} />
                      ) : (
                        <MedicineUnitSvg unit={targetRow.dose_unit} size={42} />
                      )}
                    </div>
                  </div>

                  <div className="pg-options-grid">
                    {quantityOptions.map((count) => {
                      const isThisChoice = lastSelectedChoice === String(count);
                      const cardClass = [
                        "pg-option-card",
                        isThisChoice && stepFeedback === "matched"
                          ? "pg-option-card--correct"
                          : "",
                        isThisChoice && stepFeedback === "retry"
                          ? "pg-option-card--wrong"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <button
                          key={count}
                          type="button"
                          className={cardClass}
                          disabled={stepFeedback === "matched"}
                          aria-label={`Select ${count} ${targetRow.dose_unit}${
                            count === 1 ? "" : "s"
                          }`}
                          onClick={() => handleSelectQuantity(count)}
                        >
                          <RepeatedDoseUnits
                            units={count}
                            unitType={targetRow.dose_unit}
                            iconSize={40}
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* TASK 3: WHEN? (Visual time-of-day cues) */}
              {currentStep === "timing" && (
                <>
                  <div className="pg-prompt-stage" aria-hidden="true">
                    <PackageMarkerSvg marker={targetRow.marker} size={62} />
                    <RepeatedDoseUnits
                      units={targetRow.dose_units}
                      unitType={targetRow.dose_unit}
                      iconSize={34}
                    />
                    <ArrowRight size={36} color="#12304A" />
                    <div
                      className={`pg-target-slot ${
                        stepFeedback === "matched"
                          ? "pg-target-slot--matched"
                          : stepFeedback === "retry"
                            ? "pg-target-slot--retry"
                            : ""
                      }`}
                    >
                      {stepFeedback === "matched" ? (
                        <CheckCircle2 size={40} />
                      ) : stepFeedback === "retry" ? (
                        <XCircle size={38} />
                      ) : (
                        <Sun size={38} />
                      )}
                    </div>
                  </div>

                  <div className="pg-options-grid">
                    {TIME_CHOICES.map((time) => {
                      const isMultiSelected = multiTimeDraft.includes(time);
                      const isSingleMatch =
                        targetRow.times_of_day.length === 1 &&
                        lastSelectedChoice === time;
                      const isHighlighted = isMultiSelected || isSingleMatch;

                      const cardClass = [
                        "pg-option-card",
                        isHighlighted && stepFeedback === "none"
                          ? "pg-option-card--selected"
                          : "",
                        (isSingleMatch || (isMultiSelected && targetRow.times_of_day.length > 1)) &&
                        stepFeedback === "matched"
                          ? "pg-option-card--correct"
                          : "",
                        (isSingleMatch || (isMultiSelected && targetRow.times_of_day.length > 1)) &&
                        stepFeedback === "retry"
                          ? "pg-option-card--wrong"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <button
                          key={time}
                          type="button"
                          className={cardClass}
                          disabled={stepFeedback === "matched"}
                          aria-label={`Select ${time} time cue`}
                          aria-pressed={
                            targetRow.times_of_day.length > 1
                              ? isMultiSelected
                              : undefined
                          }
                          onClick={() => handleTimeCardTap(time)}
                        >
                          <TimeOfDaySvg time={time} size={74} />
                        </button>
                      );
                    })}
                  </div>

                  {targetRow.times_of_day.length > 1 && (
                    <div className="pg-multi-confirm-wrap">
                      <div className="pg-slot-dots" aria-hidden="true">
                        {targetRow.times_of_day.map((_, idx) => (
                          <span
                            key={idx}
                            className={`pg-slot-dot ${
                              idx < multiTimeDraft.length ? "pg-slot-dot--filled" : ""
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        className="pg-visual-confirm-btn"
                        disabled={
                          multiTimeDraft.length === 0 || stepFeedback === "matched"
                        }
                        aria-label="Confirm selected time pictograms"
                        onClick={() => submitTimingSelection(multiTimeDraft)}
                      >
                        <Check size={34} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* TASK 4: FOOD RELATION (Rendered ONLY when explicitly present) */}
              {currentStep === "food_relation" && targetRow.food_relation && (
                <>
                  <div className="pg-prompt-stage" aria-hidden="true">
                    <PackageMarkerSvg marker={targetRow.marker} size={64} />
                    <ArrowRight size={36} color="#12304A" />
                    <div
                      className={`pg-target-slot ${
                        stepFeedback === "matched"
                          ? "pg-target-slot--matched"
                          : stepFeedback === "retry"
                            ? "pg-target-slot--retry"
                            : ""
                      }`}
                    >
                      {stepFeedback === "matched" ? (
                        <CheckCircle2 size={40} />
                      ) : stepFeedback === "retry" ? (
                        <XCircle size={38} />
                      ) : (
                        <Utensils size={38} />
                      )}
                    </div>
                  </div>

                  <div className="pg-options-grid">
                    {FOOD_CHOICES.map((relation) => {
                      const isThisChoice = lastSelectedChoice === relation;
                      const cardClass = [
                        "pg-option-card",
                        isThisChoice && stepFeedback === "matched"
                          ? "pg-option-card--correct"
                          : "",
                        isThisChoice && stepFeedback === "retry"
                          ? "pg-option-card--wrong"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <button
                          key={relation}
                          type="button"
                          className={cardClass}
                          disabled={stepFeedback === "matched"}
                          aria-label={`Select ${relation} food cue`}
                          onClick={() => handleSelectFoodRelation(relation)}
                        >
                          <FoodRelationSvg relation={relation} size={72} />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* COMPLETION STATE (Text-Free Patient Visual Confirmation) */}
              {currentStep === "complete" && (
                <div className="pg-patient-complete">
                  <div className="pg-patient-complete-badge" aria-hidden="true">
                    <Check size={42} />
                  </div>
                  <div className="pg-patient-complete-strip" aria-hidden="true">
                    <PackageMarkerSvg marker={targetRow.marker} size={58} />
                    <RepeatedDoseUnits
                      units={targetRow.dose_units}
                      unitType={targetRow.dose_unit}
                      iconSize={34}
                    />
                    {targetRow.times_of_day.map((time) => (
                      <TimeOfDaySvg key={time} time={time} size={54} />
                    ))}
                    {targetRow.food_relation && (
                      <FoodRelationSvg relation={targetRow.food_relation} size={52} />
                    )}
                  </div>
                  <button
                    type="button"
                    className="pg-option-card"
                    style={{ minHeight: "68px", minWidth: "110px" }}
                    aria-label="Restart visual demonstration"
                    onClick={() => startFreshSession(safeTargetIndex)}
                  >
                    <RotateCcw size={30} color="#12304A" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>

            {/* 3. Optional Supplementary English / Tamil / Hindi Voice Support */}
            <section
              className="pg-voice-bar"
              aria-label={t.patientGuide.voiceSupportAria}
            >
              <div className="pg-voice-controls-row">
                <div className="pg-voice-lang-group">
                  <Volume2 size={20} color="#12304A" aria-hidden="true" />
                  <button
                    type="button"
                    className={`pg-voice-btn ${
                      voiceLang === "en-IN" ? "pg-voice-btn--active" : ""
                    }`}
                    onClick={() => handleLanguageChange("en-IN")}
                  >
                    English (en-IN)
                  </button>
                  <button
                    type="button"
                    className={`pg-voice-btn ${
                      voiceLang === "ta-IN" ? "pg-voice-btn--active" : ""
                    }`}
                    onClick={() => handleLanguageChange("ta-IN")}
                  >
                    தமிழ் (ta-IN)
                  </button>
                  <button
                    type="button"
                    className={`pg-voice-btn ${
                      voiceLang === "hi-IN" ? "pg-voice-btn--active" : ""
                    }`}
                    onClick={() => handleLanguageChange("hi-IN")}
                  >
                    हिन्दी (hi-IN)
                  </button>
                </div>

                <div className="pg-voice-play-group">
                  <button
                    type="button"
                    className="pg-voice-btn pg-voice-btn--play"
                    disabled={!voiceAvailability.available || voiceStatus === "playing"}
                    onClick={() => handleVoicePlayOrReplay(false)}
                    aria-label={
                      voiceStatus === "paused" ? t.common.resume : t.common.play
                    }
                  >
                    <Play size={18} aria-hidden="true" />
                    {voiceStatus === "paused" ? t.common.resume : t.common.play}
                  </button>

                  <button
                    type="button"
                    className="pg-voice-btn"
                    disabled={voiceStatus !== "playing"}
                    onClick={handleVoicePause}
                    aria-label={t.common.pause}
                  >
                    <Pause size={18} aria-hidden="true" />
                    {t.common.pause}
                  </button>

                  <button
                    type="button"
                    className="pg-voice-btn"
                    disabled={voiceStatus === "idle"}
                    onClick={handleVoiceStop}
                    aria-label={t.common.stop}
                  >
                    <Square size={16} aria-hidden="true" />
                    {t.common.stop}
                  </button>

                  <button
                    type="button"
                    className="pg-voice-btn"
                    disabled={!voiceAvailability.available}
                    onClick={() => {
                      tts.stop();
                      handleVoicePlayOrReplay(true);
                    }}
                    aria-label={t.common.replay}
                  >
                    <RotateCcw size={17} aria-hidden="true" />
                    {t.common.replay}
                  </button>
                </div>
              </div>

              {voiceSource && (voiceStatus === "playing" || voiceStatus === "paused") && (
                <div className="pg-alert pg-alert--info" role="status">
                  <Volume2 size={18} aria-hidden="true" />
                  <span>
                    {voiceSource === "backend"
                      ? t.common.generatedAudioLabel
                      : t.common.deviceAudioLabel}
                  </span>
                </div>
              )}

              {!voiceAvailability.available && (
                <div className="pg-alert pg-alert--warn" role="status">
                  <VolumeX size={18} aria-hidden="true" />
                  <span>{voiceAvailability.message}</span>
                </div>
              )}

              {voiceAvailability.available && voiceAvailability.message && (
                <div className="pg-alert pg-alert--info" role="status">
                  <Volume2 size={18} aria-hidden="true" />
                  <span>{voiceAvailability.message}</span>
                </div>
              )}

              {voiceError && (
                <div className="pg-alert pg-alert--warn" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>{voiceError}</span>
                </div>
              )}
            </section>
          </div>
        )}

        {/* STAFF COMPREHENSION SUMMARY & BACKEND SUBMISSION (Separate from Patient View) */}
        {activePanel === "staff_summary" && !purePatientMode && (
          <section
            className="pg-staff-card"
            aria-label="Staff comprehension observation summary"
          >
            <div className="pg-alert pg-alert--warn">
              <ShieldAlert size={20} aria-hidden="true" />
              <div>
                <strong>{t.patientGuide.summaryDisclaimerTitle}</strong>{" "}
                {t.patientGuide.summaryDisclaimerBody}
              </div>
            </div>

            <div className="pg-meta-grid">
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.planIdVersion}</div>
                <div className="pg-meta-value">
                  {session.plan_id} ({session.plan_version})
                </div>
              </div>
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.demoSessionId}</div>
                <div className="pg-meta-value">{session.demo_session_id}</div>
              </div>
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.targetMedicine}</div>
                <div className="pg-meta-value">
                  {targetMed?.medicine_name || targetRow.medicine_id}{" "}
                  {targetMed?.strength ? `(${targetMed.strength})` : ""}
                </div>
              </div>
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.completionTime}</div>
                <div className="pg-meta-value">
                  <Clock size={14} style={{ verticalAlign: "-2px" }} aria-hidden="true" />{" "}
                  {session.completed_at_ms
                    ? formatDurationSeconds(
                        session.completed_at_ms - session.started_at_ms
                      )
                    : t.patientGuide.sessionInProgress}
                </div>
              </div>
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.staffAssistance}</div>
                <div className="pg-meta-value">
                  {session.staff_assistance_used
                    ? `${t.patientGuide.yesLoggedPrefix}${session.staff_assistance_events.length}${t.patientGuide.yesLoggedSuffix}`
                    : t.patientGuide.noneRecorded}
                </div>
              </div>
              <div className="pg-meta-box">
                <div className="pg-meta-label">{t.patientGuide.optionalVoiceSupport}</div>
                <div className="pg-meta-value">
                  {session.voice_support_used
                    ? `${t.patientGuide.voiceUsedPrefix} (${session.voice_languages_used.join(", ")})`
                    : t.patientGuide.voiceNotUsed}
                </div>
              </div>
            </div>

            <div className="pg-table-wrap">
              <table className="pg-table">
                <thead>
                  <tr>
                    <th>{t.patientGuide.colTask}</th>
                    <th>{t.patientGuide.colResult}</th>
                    <th>{t.patientGuide.colInputVsExpected}</th>
                    <th>{t.patientGuide.colTimestamp}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{formatTaskName("medicine_match", t)}</td>
                    <td>
                      <ObservationStatusPill
                        attempted={session.medicine_match.attempted}
                        correct={session.medicine_match.correct}
                        couldNotComplete={session.medicine_match.could_not_complete}
                        t={t}
                      />
                    </td>
                    <td>
                      {t.patientGuide.selectedLabel}{" "}
                      <code>
                        {session.medicine_match.first_attempt_value ?? "—"}
                      </code>{" "}
                      / {t.patientGuide.expectedLabel}{" "}
                      <code>{session.medicine_match.expected_value}</code>
                    </td>
                    <td>{session.medicine_match.recorded_at ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>{formatTaskName("quantity", t)}</td>
                    <td>
                      <ObservationStatusPill
                        attempted={session.quantity.attempted}
                        correct={session.quantity.correct}
                        couldNotComplete={session.quantity.could_not_complete}
                        t={t}
                      />
                    </td>
                    <td>
                      {t.patientGuide.selectedLabel}{" "}
                      <code>
                        {session.quantity.first_attempt_value ?? "—"}
                      </code>{" "}
                      / {t.patientGuide.expectedLabel}{" "}
                      <code>
                        {session.quantity.expected_value} {targetRow.dose_unit}
                      </code>
                    </td>
                    <td>{session.quantity.recorded_at ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>{formatTaskName("timing", t)}</td>
                    <td>
                      <ObservationStatusPill
                        attempted={session.timing.attempted}
                        correct={session.timing.correct}
                        couldNotComplete={session.timing.could_not_complete}
                        t={t}
                      />
                    </td>
                    <td>
                      {t.patientGuide.selectedLabel}{" "}
                      <code>
                        {session.timing.first_attempt_value?.join(", ") || "—"}
                      </code>{" "}
                      / {t.patientGuide.expectedLabel}{" "}
                      <code>
                        {session.timing.expected_value?.join(", ") || "—"}
                      </code>
                    </td>
                    <td>{session.timing.recorded_at ?? "—"}</td>
                  </tr>
                  <tr>
                    <td>{formatTaskName("food_relation", t)}</td>
                    <td>
                      {!session.food_relation_applicable ? (
                        <span className="pg-pill pg-pill--neutral">
                          {t.patientGuide.notApplicableFood}
                        </span>
                      ) : (
                        <ObservationStatusPill
                          attempted={session.food_relation.attempted}
                          correct={session.food_relation.correct}
                          couldNotComplete={
                            session.food_relation.could_not_complete
                          }
                          t={t}
                        />
                      )}
                    </td>
                    <td>
                      {session.food_relation_applicable ? (
                        <>
                          {t.patientGuide.selectedLabel}{" "}
                          <code>
                            {session.food_relation.first_attempt_value ?? "—"}
                          </code>{" "}
                          / {t.patientGuide.expectedLabel}{" "}
                          <code>{session.food_relation.expected_value}</code>
                        </>
                      ) : (
                        t.patientGuide.skippedFoodReason
                      )}
                    </td>
                    <td>
                      {session.food_relation_applicable
                        ? session.food_relation.recorded_at ?? "—"
                        : "—"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {session.staff_assistance_events.length > 0 && (
              <div>
                <h3 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>
                  {t.patientGuide.loggedExplanationsTitle}
                </h3>
                <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.88rem" }}>
                  {session.staff_assistance_events.map((ev) => (
                    <li key={ev.id}>
                      <strong>{formatTaskName(ev.task, t)}</strong> —{" "}
                      <code>{ev.timing}</code>: {ev.note} ({ev.recorded_at})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Backend Submission Block (POST /api/comprehension/submit) */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                paddingTop: "0.5rem",
                borderTop: "1px solid #d5e0ea",
              }}
            >
              <div>
                <strong>{t.patientGuide.backendPersistence}</strong>{" "}
                <code>POST /api/comprehension/submit</code>
              </div>
              <button
                type="button"
                className="pg-btn pg-btn--primary"
                disabled={isSubmitting || !submitPayload}
                onClick={() => void handleSubmitObservation()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="pg-spin" aria-hidden="true" />
                    {t.patientGuide.submittingToBackend}
                  </>
                ) : (
                  <>
                    <Send size={16} aria-hidden="true" />
                    {submitError
                      ? t.patientGuide.retrySubmit
                      : t.patientGuide.submitObservation}
                  </>
                )}
              </button>
            </div>

            {submitReceipt && (
              <div className="pg-alert pg-alert--success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <div>
                  <strong>{t.patientGuide.savedByBackend}</strong>{" "}
                  {submitReceipt.message || "Comprehension observation recorded."}
                  {(submitReceipt.submission_id || submitReceipt.id) && (
                    <>
                      {" "}
                      (ID:{" "}
                      <code>
                        {submitReceipt.submission_id || submitReceipt.id}
                      </code>
                      )
                    </>
                  )}
                </div>
              </div>
            )}

            {submitError && (
              <div className="pg-alert pg-alert--error" role="alert">
                <ShieldAlert size={18} aria-hidden="true" />
                <div>
                  <strong>{t.patientGuide.notSavedToBackend}</strong>{" "}
                  {submitError}
                </div>
              </div>
            )}

            {submitPayload && (
              <details className="pg-payload-details">
                <summary>{t.patientGuide.inspectJsonSummary}</summary>
                <pre className="pg-payload-pre">
                  {JSON.stringify(submitPayload, null, 2)}
                </pre>
              </details>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

function ObservationStatusPill({
  attempted,
  correct,
  couldNotComplete,
  t,
}: {
  attempted: boolean;
  correct: boolean | null;
  couldNotComplete: boolean;
  t: AppTranslations;
}) {
  if (couldNotComplete) {
    return (
      <span className="pg-pill pg-pill--danger">
        <XCircle size={13} aria-hidden="true" />
        {t.patientGuide.statusUnable}
      </span>
    );
  }
  if (!attempted) {
    return (
      <span className="pg-pill pg-pill--neutral">
        {t.patientGuide.statusPending}
      </span>
    );
  }
  if (correct) {
    return (
      <span className="pg-pill pg-pill--good">
        <CheckCircle2 size={13} aria-hidden="true" />
        {t.patientGuide.statusFirstTryCorrect}
      </span>
    );
  }
  return (
    <span className="pg-pill pg-pill--warn">
      <AlertTriangle size={13} aria-hidden="true" />
      {t.patientGuide.statusFirstTryIncorrect}
    </span>
  );
}

export default PatientIndependentUse;
