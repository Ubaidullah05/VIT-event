import type {
  ApprovalRejectionError,
  AuthResponse,
  HealthCheckResponse,
  LoginPayload,
  PatientPlanResponse,
  PrescriptionRecord,
  PrescriptionSummary,
  ReviewSubmissionPayload,
  SignupPayload,
  UploadPrescriptionResponse,
  UserPublic,
} from "./types";
import {
  demoApprovePrescription,
  demoExtractPrescription,
  demoFetchPatientMedicines,
  demoGetPrescription,
  demoListPrescriptions,
  demoLoginStaff,
  demoSignupStaff,
  demoSubmitReview,
  demoUploadPrescription,
} from "./demoBackend";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const TOKEN_STORAGE_KEY = "pictadose_auth_token";
const USER_STORAGE_KEY = "pictadose_auth_user";

export class ApiRequestError extends Error {
  status: number;
  rejection?: ApprovalRejectionError;

  constructor(
    message: string,
    status = 0,
    rejection?: ApprovalRejectionError
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.rejection = rejection;
  }
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): UserPublic | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserPublic) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(auth: AuthResponse): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function hasPermission(
  user: UserPublic | null,
  permission: string
): boolean {
  return Boolean(user && user.permissions.includes(permission));
}

function authHeader(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function checkBackendHealth(): Promise<{
  online: boolean;
  health?: HealthCheckResponse;
  error?: string;
}> {
  try {
    const response = await fetch(`${API_BASE}/api/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return {
        online: false,
        error: `Health check returned HTTP ${response.status}`,
      };
    }
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        online: false,
        error: "Health endpoint did not return JSON.",
      };
    }
    const health = (await response.json()) as HealthCheckResponse;
    return { online: true, health };
  } catch (err) {
    return {
      online: false,
      error:
        err instanceof Error ? err.message : "Backend API could not be reached.",
    };
  }
}

export async function signupStaff(
  payload: SignupPayload,
  useLocalDemo: boolean
): Promise<AuthResponse> {
  const auth = useLocalDemo
    ? await demoSignupStaff(payload)
    : await requestJson<AuthResponse>(`${API_BASE}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  saveAuthSession(auth);
  return auth;
}

export async function loginStaff(
  payload: LoginPayload,
  useLocalDemo: boolean
): Promise<AuthResponse> {
  const auth = useLocalDemo
    ? await demoLoginStaff(payload)
    : await requestJson<AuthResponse>(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  saveAuthSession(auth);
  return auth;
}

export async function fetchCurrentUser(): Promise<UserPublic | null> {
  const token = getStoredToken();
  if (!token) return null;
  if (token.startsWith("demo-token-")) {
    return getStoredUser();
  }
  try {
    const user = await requestJson<UserPublic>(`${API_BASE}/api/auth/me`, {
      method: "GET",
      headers: authHeader(),
    });
    try {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
    return user;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 401) {
      clearAuthSession();
      return null;
    }
    return getStoredUser();
  }
}

export async function fetchPatientMedicines(
  phone: string,
  useLocalDemo: boolean
): Promise<PatientPlanResponse> {
  const digits = phone.replace(/\D/g, "");
  if (useLocalDemo) {
    return demoFetchPatientMedicines(digits);
  }
  return requestJson<PatientPlanResponse>(
    `${API_BASE}/api/patients/${encodeURIComponent(digits)}/medicines`,
    { method: "GET" }
  );
}

export async function listPrescriptions(
  useLocalDemo: boolean
): Promise<PrescriptionSummary[]> {
  if (useLocalDemo) {
    return demoListPrescriptions();
  }
  return requestJson<PrescriptionSummary[]>(`${API_BASE}/api/prescriptions`, {
    method: "GET",
    headers: authHeader(),
  });
}

export function uploadPrescription(
  file: File,
  options: {
    useLocalDemo: boolean;
    demoPresetKey?: string;
    patientPhone?: string;
    patientName?: string;
    onProgress?: (percent: number) => void;
  }
): Promise<UploadPrescriptionResponse> {
  if (options.useLocalDemo) {
    let progress = 15;
    options.onProgress?.(progress);
    const interval = window.setInterval(() => {
      progress = Math.min(90, progress + 25);
      options.onProgress?.(progress);
    }, 80);
    return demoUploadPrescription(
      file,
      options.demoPresetKey,
      options.patientPhone,
      options.patientName
    ).finally(() => {
      window.clearInterval(interval);
      options.onProgress?.(100);
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/api/prescriptions/upload`);

    const token = getStoredToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        const pct = Math.round((event.loaded / event.total) * 100);
        options.onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(
            xhr.responseText
          ) as UploadPrescriptionResponse;
          options.onProgress?.(100);
          resolve(parsed);
        } catch {
          reject(
            new ApiRequestError(
              "Upload succeeded, but server returned invalid JSON.",
              xhr.status
            )
          );
        }
      } else {
        reject(parseXhrError(xhr));
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiRequestError(
          "Network error while uploading prescription. Check that the backend server is running.",
          0
        )
      );
    };

    const formData = new FormData();
    formData.append("file", file);
    if (options.patientPhone && options.patientPhone.trim()) {
      formData.append("patient_phone", options.patientPhone.trim());
    }
    if (options.patientName && options.patientName.trim()) {
      formData.append("patient_name", options.patientName.trim());
    }
    xhr.send(formData);
  });
}

export async function extractPrescription(
  id: string,
  useLocalDemo: boolean
): Promise<PrescriptionRecord> {
  if (useLocalDemo) {
    return demoExtractPrescription(id);
  }
  return requestJson<PrescriptionRecord>(
    `${API_BASE}/api/prescriptions/${encodeURIComponent(id)}/extract`,
    {
      method: "POST",
      headers: authHeader(),
    }
  );
}

export async function getPrescription(
  id: string,
  useLocalDemo: boolean
): Promise<PrescriptionRecord> {
  if (useLocalDemo) {
    return demoGetPrescription(id);
  }
  return requestJson<PrescriptionRecord>(
    `${API_BASE}/api/prescriptions/${encodeURIComponent(id)}`,
    {
      method: "GET",
      headers: authHeader(),
    }
  );
}

export async function submitPrescriptionReview(
  id: string,
  payload: ReviewSubmissionPayload,
  useLocalDemo: boolean
): Promise<PrescriptionRecord> {
  const user = getStoredUser();
  if (useLocalDemo) {
    return demoSubmitReview(id, payload, user?.role ?? "pharmacist");
  }
  const backendPayload = {
    action: payload.staff_verified ? "verify" : "save",
    reviewer: payload.reviewer || user?.name || "staff-reviewer",
    expected_version: payload.expected_version ?? 1,
    medicines: payload.medicines.map((m) => ({
      medicine_id: m.medicine_id.startsWith("med-manual-")
        ? null
        : m.medicine_id,
      medicine_name: m.medicine_name,
      strength: m.strength,
      dose_units: m.dose_units,
      dose_unit: m.dose_unit,
      route: m.route,
      frequency: m.frequency ?? null,
      schedule: m.schedule.map((s) => ({
        time_of_day: s.time_of_day,
        exact_time: s.exact_time,
        food_relation: s.food_relation,
      })),
      duration_days: m.duration_days,
      special_instructions: m.special_instructions,
      special_instructions_counselled:
        m.special_instructions_counselled ?? false,
      regimen_flags: m.regimen_flags ?? [],
    })),
  };
  return requestJson<PrescriptionRecord>(
    `${API_BASE}/api/prescriptions/${encodeURIComponent(id)}/review`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeader(),
      },
      body: JSON.stringify(backendPayload),
    }
  );
}

export async function approvePrescription(
  id: string,
  useLocalDemo: boolean,
  expectedVersion = 1,
  approvedBy?: string
): Promise<PrescriptionRecord> {
  const user = getStoredUser();
  const approver = approvedBy || user?.name || "pharmacist-reviewer";
  if (useLocalDemo) {
    try {
      return await demoApprovePrescription(
        id,
        user?.role ?? "pharmacist",
        approver
      );
    } catch (err) {
      const typed = err as Error & { rejection?: ApprovalRejectionError };
      throw new ApiRequestError(
        typed.message || "Prescription approval was rejected.",
        422,
        typed.rejection
      );
    }
  }
  return requestJson<PrescriptionRecord>(
    `${API_BASE}/api/prescriptions/${encodeURIComponent(id)}/approve`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader(),
      },
      body: JSON.stringify({
        approved_by: approver,
        expected_version: expectedVersion,
      }),
    }
  );
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.headers || {}),
    },
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const rejection =
      parsed && typeof parsed === "object"
        ? (parsed as ApprovalRejectionError)
        : undefined;
    const message =
      (typeof rejection?.detail === "string" ? rejection.detail : undefined) ||
      rejection?.message ||
      (rejection?.reasons && rejection.reasons.join("; ")) ||
      `Request failed with status ${response.status}`;
    throw new ApiRequestError(message, response.status, rejection);
  }

  if (!parsed) {
    throw new ApiRequestError(
      "Server returned an empty or non-JSON response.",
      response.status
    );
  }

  return parsed as T;
}

function parseXhrError(xhr: XMLHttpRequest): ApiRequestError {
  try {
    const data = JSON.parse(xhr.responseText) as ApprovalRejectionError;
    const msg =
      (typeof data.detail === "string" ? data.detail : undefined) ||
      data.message ||
      `Upload failed with status ${xhr.status}`;
    return new ApiRequestError(msg, xhr.status, data);
  } catch {
    return new ApiRequestError(
      `Upload failed with status ${xhr.status}`,
      xhr.status
    );
  }
}
