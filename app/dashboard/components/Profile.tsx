import { useState } from "react";
import { SfIdBarcode } from "../../SfIdBarcode";
import { toast } from "../../toast";
import { type DashSession, userApi } from "../session";
import { Field } from "./Panel";
import { Sheet } from "../../components/Sheet";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GENDERS: Record<string, string> = { M: "Male", F: "Female", O: "Other", N: "Prefer not to say" };

function ChangePassword({ session, onDone }: { session: DashSession; onDone: () => void }) {
  const knownEmail = session.user.email && EMAIL_RE.test(session.user.email) ? session.user.email : "";
  const blank = { email: knownEmail, old: "", pw: "", confirm: "" };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<Partial<typeof blank>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = {
      email: EMAIL_RE.test(f.email.trim()) ? "" : "Enter your account email",
      old: f.old ? "" : "Enter your current password",
      pw: f.pw.length >= 8 && /[A-Za-z]/.test(f.pw) && /\d/.test(f.pw) ? "" : "Use at least 8 characters with letters and numbers",
      confirm: f.confirm === f.pw ? "" : "Passwords do not match",
    };
    setErr(n);
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await userApi(session.token, "/changePassword", { email: f.email.trim(), oldPassword: f.old, newPassword: f.pw, password: f.pw });
    setBusy(false);
    toast(r.ok ? "Password updated." : r.message, r.ok ? "success" : "error");
    if (r.ok) onDone();
  };

  return (
    <form className="dsh-form" onSubmit={submit} noValidate>
      {!knownEmail && <Field label="Account email" error={err.email}><input type="email" autoComplete="username" value={f.email} onChange={set("email")} /></Field>}
      <Field label="Current password" error={err.old}><input type="password" autoComplete="current-password" value={f.old} onChange={set("old")} /></Field>
      <Field label="New password" error={err.pw}><input type="password" autoComplete="new-password" value={f.pw} onChange={set("pw")} /></Field>
      <Field label="Confirm new password" error={err.confirm}><input type="password" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} /></Field>
      <button className="btn primary" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
    </form>
  );
}

export default function Profile({ session }: { session: DashSession }) {
  const { user } = session;
  const [changing, setChanging] = useState(false);
  const rows: [string, unknown][] = [
    ["Name", user.name], ["SF ID", user.sfId], ["Email", user.email], ["Mobile", user.mobile],
    ["College", user.college], ["Year of passing", user.yop],
    ["City", [user.city, user.state].filter(Boolean).join(", ")],
    ["Gender", user.gender && (GENDERS[user.gender] || user.gender)],
    ["Date of birth", user.dob && String(user.dob).slice(0, 10)],
    ["Campus Ambassador", user.is_ca === undefined ? "" : Number(user.is_ca) ? "Yes" : "No"],
  ];
  return (
    <>
      <SfIdBarcode sfId={user.sfId} />
      <dl className="dsh-facts">
        {rows.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>
        ))}
      </dl>
      <button type="button" className="btn dsh-change" aria-haspopup="dialog" onClick={() => setChanging(true)}>Change password</button>
      {changing && (
        <Sheet title="Change password" onClose={() => setChanging(false)}>
          <ChangePassword session={session} onDone={() => setChanging(false)} />
        </Sheet>
      )}
    </>
  );
}
