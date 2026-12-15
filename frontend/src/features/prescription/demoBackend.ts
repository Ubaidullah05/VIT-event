import type {
  AuthResponse,
  LoginPayload,
  MedicationRecord,
  PatientPlanResponse,
  PrescriptionRecord,
  PrescriptionStatus,
  PrescriptionSummary,
  ReviewSubmissionPayload,
  SignupPayload,
  StaffRole,
  UploadPrescriptionResponse,
  UserPublic,
} from "./types";

export interface DemoSamplePreset {
  key: string;
  label: string;
  description: string;
  fileName: string;
  fileType: string;
  recordFactory: (id: string, patientPhone?: string | null, patientName?: string | null) => PrescriptionRecord;
}

const ROLE_PERMISSIONS: Record<StaffRole, string[]> = {
  pharmacist: [
    "prescriptions:approve",
    "prescriptions:create",
    "prescriptions:read",
    "prescriptions:review",
    "prescriptions:verify",
  ],
  caregiver: [
    "prescriptions:create",
    "prescriptions:read",
    "prescriptions:review",
  ],
};

const demoStore = new Map<string, PrescriptionRecord>();
const demoPresetMap = new Map<string, string>();
const demoUsers = new Map<string, { user: UserPublic; password: string }>();
let demoCounter = 100;

function seedDemoUsers() {
  if (demoUsers.size > 0) return;
  const accounts: Array<{
    id: string;
    name: string;
    phone: string;
    role: StaffRole;
    password: string;
  }> = [
    {
      id: "demo-pharmacist-1",
      name: "Dr. Meera (Demo Pharmacist)",
      phone: "9111111111",
      role: "pharmacist",
      password: "pharmacist123",
    },
    {
      id: "demo-caregiver-1",
      name: "Riya (Demo Caregiver)",
      phone: "9222222222",
      role: "caregiver",
      password: "caregiver123",
    },
  ];
  for (const acc of accounts) {
    demoUsers.set(acc.phone, {
      password: acc.password,
      user: {
        id: acc.id,
        name: acc.name,
        phone: acc.phone,
        role: acc.role,
        permissions: ROLE_PERMISSIONS[acc.role],
        created_at: new Date().toISOString(),
      },
    });
  }
}

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "");
}

function seedDemoData() {
  if (demoStore.size > 0) return;
  const seededId = "rx-demo-seed-1";
  demoStore.set(seededId, {
    id: seededId,
    status: "approved",
    version: 2,
    extraction_mode: "demo",
    patient_phone: "9876543210",
    patient_name: "Demo Patient",
    warnings: [
      "Demo Mode sample approved prescription (no real patient data).",
    ],
    approved_by: "Dr. Meera (pharmacist)",
    approved_at: new Date().toISOString(),
    medicines: [
      {
        medicine_id: "med-seed-1",
        medicine_name: "Amoxicillin",
        strength: "500 mg",
        dose_units: 1,
        dose_unit: "capsule",
        route: "Oral",
        schedule: [
          { time_of_day: "morning", exact_time: "08:00", food_relation: "after" },
          { time_of_day: "evening", exact_time: "20:00", food_relation: "after" },
        ],
        duration_days: 5,
        special_instructions: "Finish full 5-day course",
        confidence: { medicine_name: 0.97, strength: 0.95, dose_units: 0.98 },
        warnings: [],
        review_required: false,
      },
      {
        medicine_id: "med-seed-2",
        medicine_name: "Paracetamol",
        strength: "500 mg",
        dose_units: 1,
        dose_unit: "tablet",
        route: "Oral",
        schedule: [
          { time_of_day: "morning", exact_time: "08:00", food_relation: "after" },
          { time_of_day: "bedtime", exact_time: "22:00", food_relation: "after" },
        ],
        duration_days: 3,
        special_instructions: "Take with a full glass of water",
        confidence: { medicine_name: 0.99, strength: 0.97, dose_units: 0.99 },
        warnings: [],
        review_required: false,
      },
    ],
  });
}

export const DEMO_SAMPLE_PRESETS: DemoSamplePreset[] = [
  {
    key: "needs_review_sample",
    label: "Sample A: Needs Review (Missing Food Relation & Low Confidence)",
    description:
      "Synthetic test prescription with one low-confidence strength and an unstated food relation.",
    fileName: "synthetic_rx_amoxicillin_needs_review.svg",
    fileType: "image/svg+xml",
    recordFactory: (id, patientPhone, patientName) => ({
      id,
      status: "needs_review",
      version: 1,
      extraction_mode: "demo",
      patient_phone: patientPhone ?? null,
      patient_name: patientName ?? null,
      warnings: [
        "Demo extraction active: simulated output for staff workflow testing (not Gemini output).",
        "One or more fields require pharmacist confirmation before approval.",
      ],
      approved_at: null,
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
          confidence: {
            medicine_name: 0.96,
            strength: 0.68,
            dose_units: 0.94,
            dose_unit: 0.92,
            route: 0.89,
            schedule: 0.72,
            duration_days: 0.91,
          },
          warnings: [
            "Strength handwriting confidence is below 0.80 — confirm against original prescription.",
            "Food relationship was not stated; do not guess before/with/after meals.",
          ],
          review_required: true,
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
          confidence: {
            medicine_name: 0.98,
            strength: 0.95,
            dose_units: 0.97,
            dose_unit: 0.96,
            route: 0.95,
            schedule: 0.93,
            duration_days: 0.94,
          },
          warnings: [],
          review_required: false,
        },
      ],
    }),
  },
  {
    key: "blocked_sample",
    label: "Sample B: Blocked (Ambiguous Dose & Missing Time of Day)",
    description:
      "Synthetic test prescription blocked until missing dose unit and vague schedule are resolved.",
    fileName: "synthetic_rx_metformin_blocked.svg",
    fileType: "image/svg+xml",
    recordFactory: (id, patientPhone, patientName) => ({
      id,
      status: "blocked",
      version: 1,
      extraction_mode: "demo",
      patient_phone: patientPhone ?? null,
      patient_name: patientName ?? null,
      warnings: [
        "Demo extraction active: simulated output for staff workflow testing (not Gemini output).",
        "Approval is blocked: mandatory dose quantity/unit or administration time is missing or unsupported.",
      ],
      approved_at: null,
      medicines: [
        {
          medicine_id: "med-demo-3",
          medicine_name: "Metformin",
          strength: null,
          dose_units: null,
          dose_unit: null,
          route: "Oral",
          schedule: [
            {
              time_of_day: null,
              exact_time: null,
              food_relation: "with",
            },
          ],
          duration_days: null,
          special_instructions: null,
          confidence: {
            medicine_name: 0.87,
            strength: 0.35,
            dose_units: 0.25,
            dose_unit: 0.2,
            route: 0.88,
            schedule: 0.41,
            duration_days: null,
          },
          warnings: [
            "Dose quantity and unit could not be safely read (whole tablets or capsules required).",
            "Time of day is missing from ambiguous handwriting — must be confirmed by staff.",
          ],
          review_required: true,
        },
      ],
    }),
  },
];

export function createSyntheticPrescriptionPreviewUrl(presetKey: string): string {
  const isBlocked = presetKey === "blocked_sample";
  const lines = isBlocked
    ? [
        "SYNTHETIC DEMO RX (NO REAL PATIENT)",
        "Rx #DEMO-BLK-02",
        "1. Metformin [unclear strength] — [unclear dose]",
        "   Take with food (time unclear)",
      ]
    : [
        "SYNTHETIC DEMO RX (NO REAL PATIENT)",
        "Rx #DEMO-REV-01",
        "1. Amoxicillin 500 mg — 1 capsule",
        "   Morning & Evening x 5 days",
        "2. Paracetamol 500 mg — 1 tablet",
        "   08:00 & 22:00 after food x 3 days",
      ];

  const textNodes = lines
    .map(
      (line, idx) =>
        `<text x="36" y="${70 + idx * 42}" font-family="monospace" font-size="18" fill="${
          idx === 0 ? "#0D9488" : "#12304A"
        }" font-weight="${idx === 0 ? "700" : "500"}">${line}</text>`
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="360" viewBox="0 0 680 360">
    <rect width="680" height="360" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" rx="12"/>
    <rect x="20" y="20" width="640" height="320" fill="#F8FAFC" stroke="#E2E8F0" stroke-dasharray="6 4" rx="8"/>
    ${textNodes}
    <text x="36" y="324" font-family="sans-serif" font-size="13" fill="#64748B">Synthetic sample generated locally for workflow verification</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function validateMedicinesForSafety(medicines: MedicationRecord[]): {
  blockingErrors: string[];
  reviewWarnings: string[];
} {
  const blockingErrors: string[] = [];
  const reviewWarnings: string[] = [];

  if (medicines.length === 0) {
    blockingErrors.push("At least one medicine is required.");
    return { blockingErrors, reviewWarnings };
  }

  medicines.forEach((med, index) => {
    const label = med.medicine_name.trim() || `Medicine #${index + 1}`;
    if (!med.medicine_name.trim()) {
      blockingErrors.push(`Medicine #${index + 1}: Medicine name is required.`);
    }
    if (
      med.dose_units === null ||
      !Number.isInteger(med.dose_units) ||
      med.dose_units <= 0
    ) {
      blockingErrors.push(
        `${label}: Dose quantity must be a positive whole number (MVP supports whole tablets or capsules only).`
      );
    }
    if (med.dose_unit !== "tablet" && med.dose_unit !== "capsule") {
      blockingErrors.push(
        `${label}: Dose unit must be either tablet or capsule.`
      );
    }
    if (med.schedule.length === 0) {
      blockingErrors.push(
        `${label}: At least one explicitly prescribed schedule entry is required.`
      );
    } else {
      med.schedule.forEach((entry, sIdx) => {
        if (!entry.time_of_day) {
          blockingErrors.push(
            `${label} (dose ${sIdx + 1}): Time of day is required (morning, midday, evening, or bedtime).`
          );
        }
      });
    }
    if (!med.strength || !med.strength.trim()) {
      reviewWarnings.push(`${label}: Strength is not specified.`);
    }
    if (med.schedule.some((entry) => entry.food_relation === "unknown")) {
      reviewWarnings.push(
        `${label}: One or more doses have food relation marked as unknown.`
      );
    }
  });

  return { blockingErrors, reviewWarnings };
}

export async function demoSignupStaff(payload: SignupPayload): Promise<AuthResponse> {
  seedDemoUsers();
  await delay(200);
  const phone = normalizePhone(payload.phone);
  if (phone.length < 10 || phone.length > 15) {
    throw new Error("Enter a phone number with 10 to 15 digits.");
  }
  if (demoUsers.has(phone)) {
    throw new Error("An account with this phone number already exists. Log in instead.");
  }
  const user: UserPublic = {
    id: `demo-user-${Date.now()}`,
    name: payload.name.trim(),
    phone,
    role: payload.role,
    permissions: ROLE_PERMISSIONS[payload.role],
    created_at: new Date().toISOString(),
  };
  demoUsers.set(phone, { user, password: payload.password });
  return { token: `demo-token-${phone}`, user };
}

export async function demoLoginStaff(payload: LoginPayload): Promise<AuthResponse> {
  seedDemoUsers();
  await delay(200);
  const phone = normalizePhone(payload.phone);
  const existing = demoUsers.get(phone);
  if (!existing || existing.password !== payload.password) {
    throw new Error("Phone number and password do not match an account.");
  }
  return { token: `demo-token-${phone}`, user: existing.user };
}

export async function demoFetchPatientMedicines(
  phone: string
): Promise<PatientPlanResponse> {
  seedDemoData();
  await delay(200);
  const normalized = normalizePhone(phone);
  const matches = Array.from(demoStore.values()).filter(
    (r) =>
      r.patient_phone === normalized &&
      (r.status === "approved" || r.status === "plan_generated")
  );
  return {
    patient_phone: normalized,
    patient_name: matches[0]?.patient_name ?? null,
    prescriptions: matches.map((r) => ({
      prescription_id: r.id,
      approved_at: r.approved_at,
      approved_by: r.approved_by ?? "Demo Pharmacist",
      medicines: r.medicines.map((m) => ({
        medicine_id: m.medicine_id,
        medicine_name: m.medicine_name,
        strength: m.strength,
        dose_units: m.dose_units,
        dose_unit: m.dose_unit,
        schedule: m.schedule,
        duration_days: m.duration_days,
        special_instructions: m.special_instructions,
      })),
    })),
  };
}

export async function demoListPrescriptions(): Promise<PrescriptionSummary[]> {
  seedDemoData();
  await delay(150);
  return Array.from(demoStore.values())
    .reverse()
    .map((r) => ({
      id: r.id,
      status: r.status,
      version: r.version ?? 1,
      patient_phone: r.patient_phone ?? null,
      patient_name: r.patient_name ?? null,
      medicines_count: r.medicines.length,
      reviewed_by: r.reviewed_by ?? null,
      approved_by: r.approved_by ?? null,
      approved_at: r.approved_at,
      created_at: r.approved_at ?? new Date().toISOString(),
    }));
}

export async function demoUploadPrescription(
  _file: File,
  presetKey?: string,
  patientPhone?: string,
  patientName?: string
): Promise<UploadPrescriptionResponse> {
  seedDemoData();
  await delay(350);
  demoCounter += 1;
  const id = `rx-demo-${demoCounter}`;
  if (presetKey) {
    demoPresetMap.set(id, presetKey);
  }
  const normalizedPhone = patientPhone ? normalizePhone(patientPhone) : null;
  const initialRecord: PrescriptionRecord = {
    id,
    status: "uploaded",
    version: 1,
    extraction_mode: null,
    patient_phone: normalizedPhone || null,
    patient_name: patientName?.trim() || null,
    medicines: [],
    warnings: [],
    approved_at: null,
  };
  demoStore.set(id, initialRecord);
  return {
    id,
    status: "uploaded",
    version: 1,
    patient_phone: initialRecord.patient_phone,
    patient_name: initialRecord.patient_name,
  };
}

export async function demoExtractPrescription(
  id: string
): Promise<PrescriptionRecord> {
  await delay(650);
  const existing = demoStore.get(id);
  const presetKey = demoPresetMap.get(id) || "needs_review_sample";
  const preset =
    DEMO_SAMPLE_PRESETS.find((p) => p.key === presetKey) ||
    DEMO_SAMPLE_PRESETS[0];
  const record = preset.recordFactory(
    id,
    existing?.patient_phone ?? null,
    existing?.patient_name ?? null
  );
  demoStore.set(id, record);
  return structuredClone(record);
}

export async function demoGetPrescription(
  id: string
): Promise<PrescriptionRecord> {
  await delay(150);
  const record = demoStore.get(id);
  if (!record) {
    throw new Error(`Demo prescription ${id} was not found.`);
  }
  return structuredClone(record);
}

export async function demoSubmitReview(
  id: string,
  payload: ReviewSubmissionPayload,
  userRole: StaffRole = "pharmacist"
): Promise<PrescriptionRecord> {
  await delay(300);
  const existing = demoStore.get(id);
  if (!existing) {
    throw new Error(`Demo prescription ${id} was not found.`);
  }

  if (payload.staff_verified && userRole !== "pharmacist") {
    throw new Error(
      "Only a pharmacist can verify a prescription. Save draft corrections instead."
    );
  }

  const { blockingErrors, reviewWarnings } = validateMedicinesForSafety(
    payload.medicines
  );

  const sanitizedMedicines: MedicationRecord[] = payload.medicines.map((m) => ({
    ...m,
    review_required: blockingErrors.length > 0 || !payload.staff_verified,
  }));

  let nextStatus: PrescriptionStatus = "needs_review";
  if (blockingErrors.length > 0) {
    nextStatus = "blocked";
  } else if (payload.staff_verified) {
    nextStatus = "verified";
  }

  const updated: PrescriptionRecord = {
    ...existing,
    version: (existing.version ?? 1) + 1,
    status: nextStatus,
    medicines: sanitizedMedicines,
    reviewed_by: payload.reviewer ?? existing.reviewed_by ?? null,
    warnings: [
      "Demo mode simulation: changes saved locally (connect backend for clinical persistence).",
      ...blockingErrors,
      ...reviewWarnings,
    ],
    approved_at: null,
  };
  demoStore.set(id, updated);
  return structuredClone(updated);
}

export async function demoApprovePrescription(
  id: string,
  userRole: StaffRole = "pharmacist",
  approvedBy = "Demo Pharmacist"
): Promise<PrescriptionRecord> {
  await delay(300);
  if (userRole !== "pharmacist") {
    const err = new Error(
      "Your role (caregiver) cannot approve prescriptions. Ask a pharmacist to continue."
    ) as Error & {
      rejection?: { detail: string; reasons: string[] };
    };
    err.rejection = {
      detail: "Pharmacist permission required.",
      reasons: ["Only a pharmacist can give final clinical approval."],
    };
    throw err;
  }

  const existing = demoStore.get(id);
  if (!existing) {
    throw new Error(`Demo prescription ${id} was not found.`);
  }

  const { blockingErrors } = validateMedicinesForSafety(existing.medicines);
  if (existing.status !== "verified" || blockingErrors.length > 0) {
    const reasons = [
      ...(existing.status !== "verified"
        ? ["Prescription must be verified by staff before approval."]
        : []),
      ...blockingErrors,
    ];
    const err = new Error(reasons.join(" ")) as Error & {
      rejection?: { detail: string; reasons: string[] };
    };
    err.rejection = {
      detail: "Prescription is not eligible for approval.",
      reasons,
    };
    throw err;
  }

  const approved: PrescriptionRecord = {
    ...existing,
    status: "approved",
    approved_by: approvedBy,
    approved_at: new Date().toISOString(),
  };
  demoStore.set(id, approved);
  return structuredClone(approved);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
