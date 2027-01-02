import type { AccoUser, PaymentType } from "./api";

/** A payment Razorpay accepted that our server has not confirmed yet. Kept so nobody pays again meanwhile. */
export type PendingPayment = { user: string; type: PaymentType; paymentId: string; at: number };

const KEY = "sf_acco_pending_test";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

const userKey = (user: AccoUser) => String(user.sfId ?? user.id ?? user.email ?? "");

export function readPending(user: AccoUser): PendingPayment | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null") as PendingPayment | null;
    return saved && saved.user === userKey(user) && Date.now() - saved.at < KEEP_MS ? saved : null;
  } catch {
    return null;
  }
}

export function savePending(user: AccoUser, type: PaymentType, paymentId: string): PendingPayment {
  const pending = { user: userKey(user), type, paymentId, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(pending)); } catch { /* storage blocked: held in memory only */ }
  return pending;
}

export function clearPending() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
