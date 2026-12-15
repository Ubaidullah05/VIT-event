import type {
  ComprehensionSubmitPayload,
  ComprehensionSubmitResponse,
} from "./types";

const API_BASE = (
  (import.meta as { env?: Record<string, string | undefined> }).env
    ?.VITE_API_BASE_URL || ""
).replace(/\/$/, "");

export class ComprehensionApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "ComprehensionApiError";
    this.status = status;
  }
}

export async function submitComprehensionResult(
  payload: ComprehensionSubmitPayload,
  fetchImpl: typeof fetch = fetch
): Promise<ComprehensionSubmitResponse> {
  let response: Response;
  try {
    response = await fetchImpl(`${API_BASE}/api/comprehension/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new ComprehensionApiError(
      err instanceof Error
        ? `Could not reach backend (/api/comprehension/submit): ${err.message}. Result was not saved.`
        : "Could not reach backend (/api/comprehension/submit). Result was not saved.",
      0
    );
  }

  const rawText = await response.text();
  let parsed: Record<string, unknown> | null = null;
  if (rawText) {
    try {
      const candidate: unknown = JSON.parse(rawText);
      if (candidate && typeof candidate === "object") {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const serverMsg =
      (parsed && typeof parsed.detail === "string" && parsed.detail) ||
      (parsed && typeof parsed.message === "string" && parsed.message) ||
      `Backend returned HTTP ${response.status} — comprehension result was not saved.`;
    throw new ComprehensionApiError(serverMsg, response.status);
  }

  if (!parsed) {
    throw new ComprehensionApiError(
      "Backend returned an empty or non-JSON response; saved status could not be confirmed.",
      response.status
    );
  }

  const typed = parsed as ComprehensionSubmitResponse;
  if (typed.saved === false) {
    throw new ComprehensionApiError(
      typed.message || "Backend reported saved=false; result was not persisted.",
      response.status
    );
  }

  return typed;
}
