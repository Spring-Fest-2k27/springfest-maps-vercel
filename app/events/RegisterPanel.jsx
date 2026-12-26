import { useCallback, useEffect, useState } from "react";
import { INCLUDE_SELF_IN_TEAM } from "./config";
import * as api from "./api";
import { CheckIcon } from "./icons";
import { toast } from "../toast";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const blank = () => ({ sfId: "", email: "" });
const clean = (r) => ({ sfId: r.sfId.trim().toUpperCase(), email: r.email.trim() });

function checkMember(m, label) {
  if (!m.sfId) return `${label}: enter the SF ID.`;
  if (!EMAIL_RE.test(m.email)) return `${label}: enter a valid email.`;
  return null;
}

/* ------------------------------------------------------------------ */
/*  Not registered yet: solo summary or team form                      */
/* ------------------------------------------------------------------ */
function RegisterForm({ ev, session, min, max, onDone }) {
  const self = session.user;
  const selfKnown = Boolean(self.sfId && self.email);
  const lockSelf = INCLUDE_SELF_IN_TEAM && selfKnown;
  const startRows = Math.max(min, 1);

  const [rows, setRows] = useState(() =>
    Array.from({ length: startRows }, (_, i) =>
      i === 0 && INCLUDE_SELF_IN_TEAM ? { sfId: self.sfId || "", email: self.email || "" } : blank()
    )
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const solo = max === 1;

  const setRow = (i, patch) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const addRow = () => setRows((rs) => (rs.length < max ? [...rs, blank()] : rs));
  const delRow = (i) => setRows((rs) => (rs.length > Math.max(min, 1) ? rs.filter((_, j) => j !== i) : rs));

  const submit = async (e) => {
    e.preventDefault();
    const team = rows.map(clean);
    for (let i = 0; i < team.length; i++) {
      const label = i === 0 && INCLUDE_SELF_IN_TEAM ? "Your details" : `Member ${i + 1}`;
      const bad = checkMember(team[i], label);
      if (bad) return setError(bad);
    }
    const seenId = new Set();
    const seenMail = new Set();
    for (const m of team) {
      const a = m.sfId;
      const b = m.email.toLowerCase();
      if (seenId.has(a) || seenMail.has(b)) return setError("Each team member must be listed only once.");
      seenId.add(a);
      seenMail.add(b);
    }
    if (team.length < min || team.length > max) {
      return setError(
        min === max ? `This event needs exactly ${min} participant${min > 1 ? "s" : ""}.` : `Team size must be between ${min} and ${max}.`
      );
    }
    setError("");
    setBusy(true);
    try {
      await api.registerForEvent(session.token, ev.id, team);
      toast(`Registered for ${ev.name.trim()}.`);
      onDone();
    } catch (err) {
      if (/already/i.test(err.message)) {
        toast(err.message, "info");
        onDone();
      } else {
        toast(err.message, "error");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="reg-form" onSubmit={submit} noValidate>
      <h3 className="reg-h">{solo ? "Register" : "Register your team"}</h3>

      {!solo && (
        <p className="reg-hint">
          Add every team member’s SF ID and the email they signed up with.{" "}
          <strong>{rows.length}</strong> of {min === max ? min : `${min} to ${max}`} added.
        </p>
      )}

      <div className="rows">
        {rows.map((r, i) => {
          const isSelf = i === 0 && INCLUDE_SELF_IN_TEAM;
          const locked = isSelf && lockSelf;
          return (
            <div className={`row ${isSelf ? "self" : ""}`} key={i}>
              <span className="row-tag">{isSelf ? "You" : i + 1}</span>
              <input
                aria-label={`SF ID ${i + 1}`}
                placeholder="SF ID (e.g. SF0001)"
                value={r.sfId}
                readOnly={locked}
                onChange={(e) => setRow(i, { sfId: e.target.value })}
                autoComplete="off"
              />
              <input
                aria-label={`Email ${i + 1}`}
                type="email"
                placeholder="Email"
                value={r.email}
                readOnly={locked}
                onChange={(e) => setRow(i, { email: e.target.value })}
                autoComplete="off"
              />
              {!isSelf && rows.length > Math.max(min, 1) ? (
                <button type="button" className="icon-btn" aria-label={`Remove member ${i + 1}`} onClick={() => delRow(i)}>
                  ×
                </button>
              ) : (
                <span className="icon-btn ghost" />
              )}
            </div>
          );
        })}
      </div>

      {!solo && rows.length < max && (
        <button type="button" className="btn ghost small" onClick={addRow}>
          + Add member
        </button>
      )}

      {error && <p className="note error" role="alert">{error}</p>}

      <div className="reg-actions">
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Registering…" : solo ? "Register now" : "Register team"}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/*  Already registered: members, add, remove, deregister               */
/* ------------------------------------------------------------------ */
function ManageTeam({ ev, session, min, max, onGone }) {
  const solo = !ev.is_group; // what the server goes by: only group events have a team
  const [state, setState] = useState({ status: solo ? "ready" : "loading", members: [], error: "" });
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(""); // only for input mistakes: results are shown as toasts
  const [confirm, setConfirm] = useState(null);
  const [add, setAdd] = useState(blank());

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: "loading" }));
    try {
      const members = await api.getTeam(session.token, ev.id);
      setState({ status: "ready", members, error: "" });
    } catch (e) {
      setState({ status: "error", members: [], error: e.message });
    }
  }, [session.token, ev.id]);
  useEffect(() => {
    /* solo events have no team to list, and the server answers with an error if asked */
    if (!solo) load();
  }, [load, solo]);

  useEffect(() => {
    if (!confirm) return undefined;
    const t = setTimeout(() => setConfirm(null), 4500);
    return () => clearTimeout(t);
  }, [confirm]);

  const run = async (fn, okText, after) => {
    setBusy(true);
    setBad("");
    try {
      await fn();
      toast(okText);
      if (after) await after();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const members = state.members;
  const same = (a, b) => Boolean(a && b) && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const isMe = (m) => same(m.sfId, session.user.sfId) || same(m.email, session.user.email);
  const leader = members.find((m) => m.isAdmin);
  /* the server lets only the leader change the team; if it didn't say who leads, let it decide */
  const canManage = solo || (state.status === "ready" && (!leader || isMe(leader)));
  const canAdd = !solo && canManage && ev.event_status && members.length < max;
  const atMinimum = members.length <= min;
  const showRemove = !solo && canManage && members.length > 1;

  const addMember = (e) => {
    e.preventDefault();
    const m = clean(add);
    const mistake = checkMember(m, "New member");
    if (mistake) return setBad(mistake);
    run(
      () => api.addMembers(session.token, ev.id, [m]),
      `${m.sfId} added to your team.`,
      async () => {
        setAdd(blank());
        await load();
      }
    );
  };

  const removeMember = (m) => {
    const key = `rm:${m.sfId}`;
    if (confirm !== key) return setConfirm(key);
    run(
      () => api.deregisterMembers(session.token, ev.id, [{ email: m.email, sfId: m.sfId }]),
      `${m.sfId} removed.`,
      load
    );
  };

  const leave = () => {
    const key = solo ? "leave" : "team";
    if (confirm !== key) return setConfirm(key);
    if (solo) {
      const me = session.user;
      run(() => api.deregisterMembers(session.token, ev.id, [{ email: me.email, sfId: me.sfId }]), "You’re deregistered.", onGone);
    } else {
      run(() => api.deregisterTeam(session.token, ev.id), "Your team has been deregistered.", onGone);
    }
  };

  return (
    <div className="manage">
      <div className="reg-done">
        <span className="tick"><CheckIcon /></span>
        <div>
          <h3 className="reg-h">You’re registered</h3>
          <p className="reg-hint">
            {solo || !canManage ? "See you at the event." : "Manage your team below."}
          </p>
        </div>
      </div>

      {state.status === "loading" && <p className="reg-hint">Loading team…</p>}
      {state.status === "error" && (
        <p className="note error">
          {state.error}{" "}
          <button type="button" className="linklike" onClick={load}>Retry</button>
        </p>
      )}

      {members.length > 0 && (
        <p className="team-count">Your team: {members.length} {members.length === 1 ? "person" : "people"}</p>
      )}
      {members.length > 0 && (
        <ul className="members">
          {members.map((m) => {
            const me = isMe(m);
            const key = `rm:${m.sfId}`;
            return (
              <li key={m.sfId || m.email}>
                <span className="avatar" aria-hidden="true">{(m.name || m.sfId || "?").charAt(0).toUpperCase()}</span>
                <span className="who">
                  <b>{m.name || m.sfId}{me ? " (you)" : ""}{m.isAdmin ? " · leader" : ""}</b>
                  <small>{m.sfId}{m.email ? ` · ${m.email}` : ""}</small>
                </span>
                {showRemove && !me && (
                  <button type="button" className={`pill-btn ${confirm === key ? "danger" : ""}`} disabled={busy || atMinimum} onClick={() => removeMember(m)}>
                    {confirm === key ? "Confirm" : "Remove"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {showRemove && atMinimum && (
        <p className="reg-hint">
          {members.length === min ? `This event needs at least ${min} people, so nobody can be removed right now. ` : ""}
          {canAdd ? "To swap someone, add the new person first." : ev.event_status ? "To change the team, deregister it and register again." : "Registrations are closed, so nobody new can join."}
        </p>
      )}
      {!canManage && leader && (
        <p className="reg-hint">Only {leader.name || leader.sfId}, who registered this team, can add or remove people.</p>
      )}

      {canAdd && (
        <form className="add-row" onSubmit={addMember} noValidate>
          <input
            aria-label="New member SF ID"
            placeholder="SF ID"
            value={add.sfId}
            onChange={(e) => setAdd({ ...add, sfId: e.target.value })}
            autoComplete="off"
          />
          <input
            aria-label="New member email"
            type="email"
            placeholder="Email"
            value={add.email}
            onChange={(e) => setAdd({ ...add, email: e.target.value })}
            autoComplete="off"
          />
          <button type="submit" className="btn ghost small" disabled={busy}>Add member</button>
        </form>
      )}

      {bad && <p className="note error" role="alert">{bad}</p>}

      {canManage && <div className="reg-actions">
        <button type="button" className={`btn ghost small ${confirm === "leave" || confirm === "team" ? "danger" : ""}`} disabled={busy} onClick={leave}>
          {confirm === "leave" || confirm === "team"
            ? "Tap again to confirm"
            : members.length > 1
            ? "Deregister entire team"
            : "Deregister"}
        </button>
      </div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Switchboard                                                        */
/* ------------------------------------------------------------------ */
export default function RegisterPanel({ ev, session, registered, onRegistered, onUnregistered, onLogin }) {
  const min = Math.max(1, ev.min_participation || 1);
  const max = Math.max(min, ev.max_participation || min);

  if (!ev.event_status && !(registered && session && !session.expired)) {
    return <div className="reg-box"><p className="note">Registrations for this event are closed.</p></div>;
  }

  if (!session || session.expired) {
    return (
      <div className="reg-box center">
        <h3 className="reg-h">{session ? "Your session has expired" : "Login to register"}</h3>
        <p className="reg-hint">
          {session ? "Please log in again to continue." : "You need a Spring Fest account (SF ID) to register for events."}
        </p>
        <button type="button" className="btn primary" onClick={onLogin}>
          {session ? "Log in again" : "Login"}
        </button>
      </div>
    );
  }

  return (
    <div className="reg-box">
      {registered ? (
        <ManageTeam ev={ev} session={session} min={min} max={max} onGone={() => onUnregistered(ev.id)} />
      ) : (
        <RegisterForm
          ev={ev}
          session={session}
          min={min}
          max={max}
          onDone={() => onRegistered(ev.id)}
        />
      )}
    </div>
  );
}
