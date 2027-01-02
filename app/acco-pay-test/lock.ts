import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** The password lives only in the server's ACCO_TEST_PASSWORD setting, never in the code. Without it the page stays locked. */
export const COOKIE = "sf_acco_test";
export const HOURS = 12;

const password = () => {
  const p = process.env.ACCO_TEST_PASSWORD || "";
  return p.length >= 12 ? p : null;
};
const sign = (key: string, text: string) => createHmac("sha256", key).update(text).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const isSetUp = () => password() !== null;

export function isRight(typed: string) {
  const p = password();
  return p !== null && same(sign(p, "typed:" + typed), sign(p, "typed:" + p));
}

/** A signed pass that runs out by itself. Changing the password cancels every pass. */
export function newPass() {
  const until = String(Date.now() + HOURS * 3600_000);
  return `${until}.${sign(password()!, "pass:" + until)}`;
}

export function passIsValid(pass: string | undefined) {
  const p = password();
  const [until, mark] = (pass ?? "").split(".");
  return p !== null && !!mark && same(Buffer.from(mark).toString("hex"), Buffer.from(sign(p, "pass:" + until)).toString("hex")) && Number(until) > Date.now();
}
