import { useState } from "react";
import { toast } from "../../toast";
import { type DashSession, userApi } from "../session";
import { Field, LoadError, Status } from "./Panel";
import { Select } from "../../components/Sheet";
import { formatDate, useList } from "./useList";

const TOPICS = ["Payment", "Accommodation", "Event registration", "Login or account", "Other"];

type Complaint = { id?: number | string; complaint_id?: number | string; type: string; issue: string; status: string; remarks?: string; created_at?: string };

export default function ReportIssue({ session }: { session: DashSession }) {
  const list = useList<Complaint>(session.token, "/complaints/fetchComplaints");
  const [f, setF] = useState({ type: "", issue: "" });
  const [err, setErr] = useState({ type: "", issue: "" });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<number | string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = { type: f.type ? "" : "Choose what this is about", issue: f.issue.trim() ? "" : "Describe what went wrong" };
    setErr(n);
    if (n.type || n.issue) return;
    setBusy(true);
    const r = await userApi(session.token, "/complaints/submitComplaints", { type: f.type, issue: f.issue.trim() });
    setBusy(false);
    toast(r.ok ? "Issue reported." : r.message, r.ok ? "success" : "error");
    if (!r.ok) return;
    setF({ type: "", issue: "" });
    void list.reload();
  };

  const cancel = async (id: number | string) => {
    if (confirm !== id) { setConfirm(id); return; }
    setBusy(true);
    const r = await userApi(session.token, "/complaints/cancelComplaints", { complaint_id: Number(id) });
    setBusy(false);
    setConfirm(null);
    toast(r.ok ? "Report cancelled." : r.message, r.ok ? "success" : "error");
    if (r.ok) void list.reload();
  };

  return (
    <>
      <form className="dsh-form" onSubmit={submit} noValidate>
        <Field label="What is it about?" error={err.type}>
          <Select label="What is it about?" placeholder="Choose a topic" options={TOPICS} value={f.type}
            onChange={(type) => { setF({ ...f, type }); setErr({ ...err, type: "" }); }} />
        </Field>
        <Field label="What went wrong?" error={err.issue}>
          <textarea rows={4} value={f.issue} onChange={(e) => { setF({ ...f, issue: e.target.value }); setErr({ ...err, issue: "" }); }} />
        </Field>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? "Please wait…" : "Report issue"}</button>
      </form>

      <h3>Your reports</h3>
      {list.status === "loading" && <p className="dsh-note">Loading your reports…</p>}
      {list.status === "error" && <LoadError message={list.error} onRetry={list.reload} />}
      {list.status === "ready" && !list.items.length && <p className="dsh-note">Nothing reported so far.</p>}
      <ul className="dsh-list">
        {list.items.map((it, i) => {
          const id = it.id ?? it.complaint_id;
          return (
            <li key={id ?? i} className="dsh-entry">
              <div><b>{it.type}</b><Status>{it.status || "Unknown"}</Status></div>
              <p>{it.issue}</p>
              {it.remarks && <p><strong>Reply:</strong> {it.remarks}</p>}
              <footer>
                <span>{formatDate(it.created_at)}</span>
                {id !== undefined && /^(in progress|pending|open)$/i.test((it.status || "").trim()) && (
                  <button type="button" className="linklike" disabled={busy} onClick={() => cancel(id)}>
                    {confirm === id ? "Tap again to cancel" : "Cancel report"}
                  </button>
                )}
              </footer>
            </li>
          );
        })}
      </ul>
    </>
  );
}
