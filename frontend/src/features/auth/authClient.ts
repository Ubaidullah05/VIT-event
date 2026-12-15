export type Role = "pharmacist" | "caregiver";

export type Permission =
  | "prescriptions:create"
  | "prescriptions:read"
  | "prescriptions:review"
  | "prescriptions:verify"
  | "prescriptions:approve";

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  role: Role;
  permissions: Permission[];
  created_at: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "pictadose_staff_token";
const USER_KEY = "pictadose_staff_user";

export const ROLE_LABELS: Record<Role, string> = {
  pharmacist: "Pharmacist",
  caregiver: "Caregiver",
};

export function normalizePhone(raw: string): string {
  return (raw || "").replace(/\D/g, "");
}

export function isValidPhone(phone: string): boolean {
  return phone.length >= 10 && phone.length <= 15;
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, session.token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  } catch {
    // ignore
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const msg =
      (data && typeof data.detail === "string" && data.detail) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (!data) throw new Error("Empty response from server.");
  return data as T;
}

export async function signupStaff(payload: {
  name: string;
  phone: string;
  password: string;
  role: Role;
}): Promise<AuthSession> {
  const res = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const session = await parseJson<AuthSession>(res);
  saveSession(session);
  return session;
}

export async function loginStaff(payload: {
  phone: string;
  password: string;
}): Promise<AuthSession> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const session = await parseJson<AuthSession>(res);
  saveSession(session);
  return session;
}
