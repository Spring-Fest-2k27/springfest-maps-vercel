import { TOKEN_KEYS } from "./config";

const hasStorage = () => {
  try {
    return typeof localStorage !== "undefined";
  } catch {
    return false;
  }
};

/** Dev helper: open the page with ?token=<jwt> once and it is saved + removed from the URL. */
export function captureTokenFromUrl() {
  if (typeof window === "undefined" || !hasStorage()) return;
  try {
    const url = new URL(window.location.href);
    const t = url.searchParams.get("token");
    if (!t) return;
    localStorage.setItem(TOKEN_KEYS[0], t);
    url.searchParams.delete("token");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  } catch {
    /* ignore */
  }
}

function clean(raw) {
  if (!raw) return null;
  let v = String(raw).trim();
  try {
    const parsed = JSON.parse(v);
    if (typeof parsed === "string") v = parsed;
    else if (parsed && typeof parsed === "object") v = parsed.token || parsed.jwt || parsed.accessToken || "";
  } catch {
    /* plain string */
  }
  v = String(v || "").replace(/^Bearer\s+/i, "").replace(/^"|"$/g, "");
  return v.split(".").length === 3 ? v : null;
}

export function getToken() {
  if (!hasStorage()) return null;
  for (const k of TOKEN_KEYS) {
    const t = clean(localStorage.getItem(k));
    if (t) return t;
  }
  return null;
}

export function clearToken() {
  if (!hasStorage()) return;
  TOKEN_KEYS.forEach((k) => localStorage.removeItem(k));
}

export function decodeToken(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** { token, expired, user: { sfId, email, name } } or null when logged out */
export function getSession() {
  const token = getToken();
  if (!token) return null;
  const p = decodeToken(token) || {};
  const expired = typeof p.exp === "number" && p.exp * 1000 < Date.now();
  return {
    token,
    expired,
    user: { sfId: p.sfId || "", email: p.email || "", name: p.name || "" },
  };
}
