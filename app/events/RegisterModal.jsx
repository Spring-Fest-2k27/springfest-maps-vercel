import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LOGIN_URL } from "./config";
import { useViewport } from "./hooks";
import { participationLabel } from "./genres";
import { CloseIcon, Ornament, UsersIcon } from "./icons";
import RegisterPanel from "./RegisterPanel";
import "./RegisterModal.css";

export default function RegisterModal({
  genre,
  status,
  initialEventId,
  session,
  registeredIds,
  markRegistered,
  markUnregistered,
  onRetry,
  onClose,
}) {
  const { w } = useViewport();
  const mobile = w <= 800;
  const events = genre.events;
  const [selectedId, setSelectedId] = useState(initialEventId ?? null);
  const dialogRef = useRef(null);
  const detailRef = useRef(null);

  /* desktop: always show an event on the right */
  useEffect(() => {
    if (mobile || selectedId != null || !events.length) return;
    setSelectedId((events.find((e) => e.event_status) || events[0]).id);
  }, [mobile, selectedId, events]);

  const selected = useMemo(() => events.find((e) => e.id === selectedId) || null, [events, selectedId]);

  /* body scroll lock + Esc + focus trap */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = document.activeElement;
    dialogRef.current?.querySelector("[data-autofocus]")?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const f = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([readonly]), a[href], summary, [tabindex="0"]')].filter(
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
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey, true);
      if (opener && opener.focus) opener.focus();
    };
  }, [onClose]);

  useEffect(() => {
    if (detailRef.current) detailRef.current.scrollTop = 0;
  }, [selectedId]);

  const login = useCallback(() => {
    const sep = LOGIN_URL.includes("?") ? "&" : "?";
    window.location.href = `${LOGIN_URL}${sep}redirect=${encodeURIComponent(window.location.href)}`;
  }, []);

  const showList = !mobile || !selected;
  const showDetail = !mobile || selected;

  return (
    <div className="modal-root" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef}>
        <button type="button" className="modal-x" aria-label="Close" onClick={onClose} data-autofocus>
          <CloseIcon />
        </button>

        {showList && (
          <aside className="modal-list">
            <header>
              <span className="eyebrow">Events</span>
              <h2 id="modal-title">{genre.name}</h2>
              <Ornament />
            </header>

            {status === "loading" && !events.length && <p className="reg-hint pad">Loading events…</p>}
            {status === "error" && !events.length && (
              <p className="note error pad">
                Couldn’t load the events. <button type="button" className="linklike" onClick={onRetry}>Retry</button>
              </p>
            )}

            <ul>
              {events.map((e, i) => {
                const done = registeredIds.has(Number(e.id));
                return (
                  <li key={e.id} style={{ "--i": i }}>
                    <button
                      type="button"
                      className={`ev-item ${e.id === selectedId ? "on" : ""} ${e.event_status ? "" : "closed"}`}
                      onClick={() => setSelectedId(e.id)}
                    >
                      <span className="ev-name">{e.name.trim()}</span>
                      <span className="ev-sub">{(e.tagline || "").trim()}</span>
                      <span className="ev-tags">
                        <i><UsersIcon />{participationLabel(e)}</i>
                        {done && <i className="ok">Registered</i>}
                        {!e.event_status && <i className="no">Closed</i>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}

        {showDetail && (
          <section className="modal-detail" ref={detailRef}>
            {selected ? (
              <div className="detail-in" key={selected.id}>
                {mobile && (
                  <button type="button" className="back" onClick={() => setSelectedId(null)}>
                    ← All {genre.name} events
                  </button>
                )}
                <h2 className="ev-title" id={mobile ? "modal-title" : undefined}>{selected.name.trim()}</h2>
                <p className="ev-tagline">{(selected.tagline || "").trim()}</p>
                <div className="badges">
                  <span><UsersIcon />{participationLabel(selected)}</span>
                  <span className={selected.event_status ? "open" : "shut"}>{selected.event_status ? "Registrations open" : "Closed"}</span>
                </div>
                <p className="writeup">{(selected.writeup || "").trim()}</p>

                <RegisterPanel
                  ev={selected}
                  session={session}
                  registered={registeredIds.has(Number(selected.id))}
                  onRegistered={markRegistered}
                  onUnregistered={markUnregistered}
                  onLogin={login}
                />

                {Array.isArray(selected.rules) && selected.rules.filter((r) => String(r).trim()).length > 0 && (
                  <details className="rules">
                    <summary>Rules &amp; judging</summary>
                    <ul>
                      {selected.rules
                        .filter((r) => String(r).trim())
                        .map((r, i) => (
                          <li key={i}>{String(r).trim()}</li>
                        ))}
                    </ul>
                  </details>
                )}
              </div>
            ) : (
              <p className="reg-hint pad">Pick an event to see the details and register.</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
