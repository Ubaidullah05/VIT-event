import type {
  ApprovalRejectionError,
  HealthCheckResponse,
  PrescriptionRecord,
  ReviewSubmissionPayload,
  UploadPrescriptionResponse,
} from "./types";
import {
  demoApprovePrescription,
  demoExtractPrescription,
  demoGetPrescription,
  demoSubmitReview,
  demoUploadPrescription,
} from "./demoBackend";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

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

export function uploadPrescription(
  file: File,
  options: {
    useLocalDemo: boolean;
    demoPresetKey?: string;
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
    return demoUploadPrescription(file, options.demoPresetKey).finally(() => {
      window.clearInterval(interval);
      options.onProgress?.(100);
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/api/prescriptions/upload`);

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
    { method: "POST" }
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
    { method: "GET" }
  );
}

export async function submitPrescriptionReview(
  id: string,
  payload: ReviewSubmissionPayload,
  useLocalDemo: boolean
): Promise<PrescriptionRecord> {
  if (useLocalDemo) {
    return demoSubmitReview(id, payload);
  }
  return requestJson<PrescriptionRecord>(
    `${API_BASE}/api/prescriptions/${encodeURIComponent(id)}/review`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export async function approvePrescription(
  id: string,
  useLocalDemo: boolean
): Promise<PrescriptionRecord> {
  if (useLocalDemo) {
    try {
      return await demoApprovePrescription(id);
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
    { method: "POST" }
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
      rejection?.detail ||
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
      data.detail ||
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
