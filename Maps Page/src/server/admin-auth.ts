import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "sf-admin-session";
function secret() {
  return process.env.ADMIN_SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : process.env.ADMIN_PASSWORD || "development-only-change-me");
}
function signature(value: string) { return createHmac("sha256", secret()).update(value).digest("hex"); }
export function createAdminSession(actor: string) { const value = `${actor}.${signature(actor)}`; return { name: cookieName, value, httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 }; }
export async function getAdminActor() { if (!secret()) return null; const value = (await cookies()).get(cookieName)?.value; if (!value) return null; const separator = value.lastIndexOf("."); if (separator < 1) return null; const actor = value.slice(0, separator); const provided = value.slice(separator + 1); if (!provided) return null; const expected = signature(actor); if (provided.length !== expected.length || !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) return null; return actor; }
export function verifyAdminCredentials(actor: string, password: string) { return Boolean(secret() && process.env.ADMIN_PASSWORD && actor === (process.env.ADMIN_EMAIL ?? "admin") && password === process.env.ADMIN_PASSWORD); }
export const adminCookieName = cookieName;
