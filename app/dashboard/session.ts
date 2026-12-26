import { useMemo, useSyncExternalStore } from "react";
import { clearToken, decodeToken, getSession, getToken } from "../events/auth";
import { API_BASE } from "../events/config";
import { openSignIn } from "../signIn";
import { toast } from "../toast";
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

/** True from signOut() until the sign-in form is up, so nothing else redirects in between. */
let leaving = false;
export const isSigningOut = () => leaving;
export const signOutDone = () => { leaving = false; };

const subscribe = (notify: () => void) => {
  // the phone's back button can restore this page as it was before signing out
  const onShow = (e: PageTransitionEvent) => { if (e.persisted) leaving = false; notify(); };
  window.addEventListener("storage", notify);
  window.addEventListener("pageshow", onShow);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("pageshow", onShow);
  };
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

/** Clears the session and opens the sign-in form. RootShell then resets the pages that remember who was signed in. */
export function signOut(expired = false) {
  leaving = true;
  try { clearStored(); } catch { /* storage blocked */ }
  if (expired) toast("Your session expired. Please sign in again.", "error");
  else toast("Signed out.");
  openSignIn(true);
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
