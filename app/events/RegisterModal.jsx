import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LOGIN_URL } from "./config";
import { participationLabel } from "./genres";
import RegisterPanel from "./RegisterPanel";
import "./RegisterModal.css";

export default function RegisterModal({
  genre,
  status,
  session,
  registeredIds,
  markRegistered,
  markUnregistered,
  onRetry,
  onClose,
}) {
  const events = genre.events;
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);

  /* the first open event is selected until the person picks another */
  const [pick, setPick] = useState(null);
  const firstId = useMemo(() => (events.find((e) => e.event_status) || events[0])?.id ?? null, [events]);
  const selectedId = events.some((e) => e.id === pick) ? pick : firstId;
  const selected = useMemo(() => events.find((e) => e.id === selectedId) || null, [events, selectedId]);

  /* Esc + focus trap + remember where focus was */
  useEffect(() => {
    const opener = document.activeElement;
    dialogRef.current?.querySelector("[data-autofocus]")?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const f = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([readonly]), a[href], summary')].filter(
          (el) => el.offsetParent !== null
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (opener && opener.focus) opener.focus();
    };
  }, [onClose]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [selectedId]);

  const login = useCallback(() => {
    const sep = LOGIN_URL.includes("?") ? "&" : "?";
    window.location.href = `${LOGIN_URL}${sep}redirect=${encodeURIComponent(window.location.href)}`;
  }, []);

  const rules = selected && Array.isArray(selected.rules) ? selected.rules.filter((r) => String(r).trim()) : [];

  return (
    <div className="modal-root" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`${genre.name} events`} ref={dialogRef}>
        <div className="m-roof" aria-hidden="true" />

        <button type="button" className="m-x" aria-label="Close" onClick={onClose} data-autofocus />

        {/* one tab per event */}
        <div className="m-tabs" role="tablist" aria-label={`${genre.name} events`}>
          {events.map((e) => {
            const done = registeredIds.has(Number(e.id));
            return (
              <button
                key={e.id}
                type="button"
                role="tab"
                aria-selected={e.id === selectedId}
                className={`m-tab ${e.id === selectedId ? "on" : ""} ${e.event_status ? "" : "closed"}`}
                onClick={() => setPick(e.id)}
              >
                <span className="m-tab-name">{e.name.trim()}</span>
                {done && <span className="m-tab-mark" aria-label="Registered">✓</span>}
              </button>
            );
          })}
        </div>

        <div className="m-content">
          <div className="m-scene" aria-hidden="true" />
          <section className="m-body" ref={bodyRef}>
            {selected ? (
              <div className="detail-in" key={selected.id}>
                <h2 className="ev-title">{selected.name.trim()}</h2>
                <p className="ev-meta">
                  {participationLabel(selected)}
                  {(selected.tagline || "").trim() ? ` · ${selected.tagline.trim()}` : ""}
                </p>
                {(selected.writeup || "").trim() && <p className="writeup">{selected.writeup.trim()}</p>}

                <RegisterPanel
                  ev={selected}
                  session={session}
                  registered={registeredIds.has(Number(selected.id))}
                  onRegistered={markRegistered}
                  onUnregistered={markUnregistered}
                  onLogin={login}
                />

                {rules.length > 0 && (
                  <details className="rules">
                    <summary>Rules</summary>
                    <ul>
                      {rules.map((r, i) => (
                        <li key={i}>{String(r).trim()}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ) : status === "error" ? (
              <p className="note error">
                Couldn’t load the events.{" "}
                <button type="button" className="linklike" onClick={onRetry}>
                  Retry
                </button>
              </p>
            ) : (
              <p className="reg-hint">{status === "loading" ? "Loading events…" : "No events in this category yet."}</p>
            )}
          </section>
        </div>

        <div className="m-cloud m-cloud-l" aria-hidden="true" />
        <div className="m-cloud m-cloud-r" aria-hidden="true" />
      </div>
    </div>
  );
}
