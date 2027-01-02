"use server";

import { cookies } from "next/headers";
import { COOKIE, HOURS, isRight, isSetUp, newPass } from "./lock";

const WINDOW_MS = 15 * 60_000;
const MAX_WRONG = 20;
let wrong: number[] = [];

export async function unlock(_: string, form: FormData): Promise<string> {
  if (!isSetUp()) return "This page isn’t set up on this site.";
  wrong = wrong.filter((t) => Date.now() - t < WINDOW_MS);
  if (wrong.length >= MAX_WRONG) return "Too many wrong tries. Please wait 15 minutes.";
  if (!isRight(String(form.get("password") ?? ""))) {
    wrong.push(Date.now());
    await new Promise((r) => setTimeout(r, 800));
    return "Wrong password.";
  }
  (await cookies()).set(COOKIE, newPass(), { httpOnly: true, secure: true, sameSite: "strict", path: "/acco-pay-test", maxAge: HOURS * 3600 });
  return "";
}
