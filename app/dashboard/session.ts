import { useMemo, useSyncExternalStore } from "react";
import { clearToken, decodeToken, getSession, getToken } from "../events/auth";
import { API_BASE } from "../events/config";
import { toastOnNextPage } from "../toast";
import { SESSION_EXPIRED, tokenRejected } from "../tokenRejected";

export type DashUser = {
  sfId?: string; name?: string; email?: string; mobile?: string; college?: string;
  yop?: number | string; city?: string; state?: string; gender?: string; dob?: string;
  is_ca?: number | boolean; picture?: string;
};
export type DashSession = { token: string; expired: boolean; user: DashUser };
export type ApiResult = { ok: boolean; message: string; data: unknown };

const SESSION_KEY = "sf_session";
const FIELDS: (keyof DashUser)[] = ["sfId", "name", "email", "mobile", "college", "yop", "city", "state", "gender", "dob", "is_ca", "picture"];

function readSession(): DashSession | null {
  const session = getSession();
  if (!session) return null;
  let stored: Record<string, unknown> = {};
  try {
    stored = JSON.parse(localStorage.getItem(SESSION_KEY) || "{}")?.user || {};
  } catch { /* plain token */ }
  const raw: Record<string, unknown> = { ...decodeToken(session.token), ...stored };
  raw.sfId ??= raw.sf_id;
  const user: DashUser = {};
  for (const field of FIELDS) {
    if (raw[field] !== undefined && raw[field] !== null) Object.assign(user, { [field]: raw[field] });
  }
  return { token: session.token, expired: session.expired, user };
}

const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
};
const snapshot = () => {
  try {
    return `${getToken() || ""}|${localStorage.getItem(SESSION_KEY) || ""}`;
  } catch {
    return "|";
  }
};

/** undefined while prerendering, null when signed out. */
export function useDashSession(): DashSession | null | undefined {
  const key = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => (key === null ? undefined : readSession()), [key]);
}

/** Clears the session. The full page load also resets the copy the root layout keeps in memory. */
export function signOut(expired = false) {
  try { clearStored(); } catch { /* storage blocked */ }
  if (expired) toastOnNextPage("Your session expired. Please sign in again.", "error");
  else toastOnNextPage("Signed out.");
  window.location.assign("/?login=1");
}

function clearStored() {
  localStorage.removeItem(SESSION_KEY);
  clearToken();
}

/** POST to /user/*. Every endpoint takes the token in the body and answers { code: 0 } on success. */
export async function userApi(token: string, path: string, body: Record<string, unknown> = {}): Promise<ApiResult> {
  try {
    const res = await fetch(`${API_BASE}/user${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, token }),
    });
    const json = await res.json().catch(() => null);
    if (tokenRejected(res.status, json)) {
      signOut(true);
      return { ok: false, message: SESSION_EXPIRED, data: null };
    }
    const ok = res.ok && (json?.code === undefined || Number(json.code) === 0);
    return { ok, message: json?.message || (ok ? "" : "Something went wrong. Please try again."), data: json?.data };
  } catch {
    return { ok: false, message: "Network error. Check your connection and try again.", data: null };
  }
}
