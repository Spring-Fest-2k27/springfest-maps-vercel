import { TOKEN_KEYS } from "./config";

const hasStorage = () => {
  try {
    return typeof localStorage !== "undefined";
  } catch {
    return false;
  }
};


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
  try {
    for (const k of [...TOKEN_KEYS, "sf_session"]) {
      const t = clean(localStorage.getItem(k));
      if (t) return t;
    }
  } catch { /* storage unavailable */ }
  return null;
}

export function clearToken() {
  if (!hasStorage()) return;
  [...TOKEN_KEYS, "sf_session"].forEach((k) => localStorage.removeItem(k));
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
  let savedUser = {};
  try {
    const saved = JSON.parse(localStorage.getItem("sf_session") || "null");
    if (saved?.token === token && saved.user && typeof saved.user === "object") savedUser = saved.user;
  } catch { /* fall back to token claims */ }
  const expired = typeof p.exp === "number" && p.exp * 1000 < Date.now();
  return {
    token,
    expired,
    user: {
      sfId: savedUser.sfId || savedUser.sf_id || p.sfId || p.sf_id || "",
      email: savedUser.email || p.email || "",
      name: savedUser.name || p.name || "",
    },
  };
}
