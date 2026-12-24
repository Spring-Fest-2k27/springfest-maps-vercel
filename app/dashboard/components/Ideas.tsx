import { useState } from "react";
import { toast } from "../../toast";
import { type DashSession, userApi } from "../session";
import { Field, LoadError, Status } from "./Panel";
import { formatDate, useList } from "./useList";

type Idea = { id: number; title: string; idea: string; category: string; graded: number | boolean; createdAt?: string };
const BLANK = { title: "", category: "", idea: "" };

export default function Ideas({ session }: { session: DashSession }) {
  const list = useList<Idea>(session.token, "/ideas/fetchIdeas");
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = {
      title: f.title.trim() ? "" : "Give your idea a title",
      category: f.category.trim() ? "" : "Add a category",
      idea: f.idea.trim() ? "" : "Describe your idea",
    };
    setErr(n);
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await userApi(session.token, "/ideas/submitIdeas", { title: f.title.trim(), idea: f.idea.trim(), category: f.category.trim() });
    setBusy(false);
    toast(r.ok ? "Idea submitted." : r.message, r.ok ? "success" : "error");
    if (!r.ok) return;
    setF(BLANK);
    void list.reload();
  };

  return (
    <>
      <form className="dsh-form" onSubmit={submit} noValidate>
        <Field label="Title" error={err.title}><input type="text" value={f.title} onChange={set("title")} /></Field>
        <Field label="Category" error={err.category}><input type="text" placeholder="e.g. Decor, Workshops, Tech" value={f.category} onChange={set("category")} /></Field>
        <Field label="Your idea" error={err.idea}><textarea rows={4} value={f.idea} onChange={set("idea")} /></Field>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit idea"}</button>
      </form>

      <h3>Your ideas</h3>
      {list.status === "loading" && <p className="dsh-note">Loading your ideas…</p>}
      {list.status === "error" && <LoadError message={list.error} onRetry={list.reload} />}
      {list.status === "ready" && !list.items.length && <p className="dsh-note">No ideas submitted so far.</p>}
      <ul className="dsh-list">
        {list.items.map((it) => (
          <li key={it.id} className="dsh-entry">
            <div><b>{it.title}</b><Status>{it.graded ? "Graded" : "Pending"}</Status></div>
            <p>{it.idea}</p>
            <footer><span>{[it.category, formatDate(it.createdAt)].filter(Boolean).join(" · ")}</span></footer>
          </li>
        ))}
      </ul>
    </>
  );
}
