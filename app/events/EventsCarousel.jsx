"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useViewport } from "./hooks";
import { ICONS, TrophyIcon, UsersIcon, CalendarIcon, PinIcon, Chevron, ArrowRight } from "./icons";
import { buildGenres, genreMix, placeholderGenres } from "./genres";
import { getSession } from "./auth";
import { extractRegisteredIds, fetchGenres, fetchRegistered } from "./api";
import RegisterModal from "./RegisterModal";



/* closed-carousel layout per |offset| (0 = centre) */
const CLOSED = {
  x: [0, 270, 490],
  y: [0, 26, 66],
  r: [0, 7, 12],
  s: [1, 0.88, 0.78],
  o: [1, 0.85, 0.65],
  br: [1, 0.55, 0.4],
  bl: [0, 1.5, 3],
};

/* ------------------------------------------------------------------ */
/*  Card                                                               */
/* ------------------------------------------------------------------ */
function Card({ g, pos, open, isActive, delay, onSelect }) {
  const innerRef = useRef(null);

  const onMove = (e) => {
    const el = innerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  };
  const onLeave = () => {
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const cls = ["card", isActive && "is-active", open && "is-open", pos.hidden && "is-hidden"]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={cls}
      aria-hidden={pos.hidden}
      style={{
        top: pos.y,
        width: pos.w,
        height: pos.h,
        opacity: pos.o,
        zIndex: pos.z,
        transform: `translate(-50%,-50%) translateX(${pos.x}px) rotate(${pos.r}deg) scale(${pos.s})`,
        transitionDelay: delay,
        "--br": pos.br,
        "--bl": `${pos.bl}px`,
      }}
    >
      <div
        ref={innerRef}
        className="card-inner"
        role="button"
        tabIndex={pos.hidden ? -1 : 0}
        aria-label={`${g.name} – ${open && isActive ? "details open" : "open details"}`}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
      >
        <div className="art">
          <div
            className="art-bg"
            style={{
              backgroundImage: g.img ? `url(${g.img})` : "var(--card-art)",
              backgroundPosition: g.img ? "center" : g.focus,
              backgroundSize: g.img ? "cover" : "auto 200%",
            }}
          />
          {!g.img && (
            <>
              <div className="moon" />
              <div className={`icon icon-${g.icon}`}>{ICONS[g.icon] || ICONS.star}</div>
            </>
          )}
          <div className="art-shade" />
        </div>
        <div className="shine" />
        <div className="label">
          <span>{g.name}</span>

        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function EventsCarousel() {
  const [genres, setGenres] = useState(placeholderGenres);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [active, setActive] = useState(2);
  const activeGenre = useRef("dramatics");
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(null); // { eventId: number | null }
  const closeModal = useCallback(() => setModal(null), []);
  const [intro, setIntro] = useState(true);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(null);
  const [registeredIds, setRegisteredIds] = useState(() => new Set());
  const { w: vw, h: vh } = useViewport();

  const N = genres.length;
  const wrap = (i) => ((i % N) + N) % N;
  const offsetOf = (i, a) => {
    let d = i - a;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    return d;
  };

  /* ---------- events from the API ---------- */
  const loadEvents = useCallback(async () => {
    setStatus("loading");
    try {
      const list = await fetchGenres();
      if (!list.length) throw new Error("empty");
      const next = buildGenres(list);
      setGenres(next);
      setActive((a) => { const index = next.findIndex(g => g.id === activeGenre.current); return index >= 0 ? index : Math.min(a, next.length - 1); });
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);
  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  /* ---------- session (login happens elsewhere; we just read the token) ---------- */
  useEffect(() => {
    const sync = () => setSession(getSession());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  /* ---------- which events is the user already in? ---------- */
  const eventsById = useMemo(() => {
    const m = new Map();
    genres.forEach((g) => g.events.forEach((e) => m.set(Number(e.id), e)));
    return m;
  }, [genres]);

  const refreshRegistered = useCallback(async () => {
    if (!session || session.expired || !eventsById.size) return;
    try {
      const json = await fetchRegistered(session.token);
      const { ids, count } = extractRegisteredIds(json, eventsById);
      if (ids.size || count === 0) setRegisteredIds(ids);

    } catch {
      /* not fatal – the register call reports "already registered" if so */
    }
  }, [session, eventsById]);

  useEffect(() => {
    if (status === "ready") refreshRegistered();
  }, [status, refreshRegistered]);

  const markRegistered = useCallback((id) => setRegisteredIds((s) => new Set(s).add(Number(id))), []);
  const markUnregistered = useCallback(
    (id) =>
      setRegisteredIds((s) => {
        const n = new Set(s);
        n.delete(Number(id));
        return n;
      }),
    []
  );

  /* ---------- intro ---------- */
  useEffect(() => {
    const a = requestAnimationFrame(() => setReady(true));
    const t = setTimeout(() => setIntro(false), 1600);
    return () => {
      cancelAnimationFrame(a);
      clearTimeout(t);
    };
  }, []);

  /* ---------- responsive metrics – sized from the real viewport ---------- */
  const narrow = vw < 1000;
  const k = narrow ? Math.min(.99, vw * .58 / 250, Math.max(.53, vh * .24 / 275)) : Math.max(.54, Math.min(1.28, vw / 1250, vh / 850));
  const cardW = 250 * k, cardH = 275 * k;
  const openW = narrow ? Math.min(vw * .74, 375) : 420 * k;
  const openH = narrow ? Math.min(openW * .64, 210) : 310 * k;
  const detailsRef = useRef(null);
  const [detailsHeight, setDetailsHeight] = useState(250);
  useEffect(() => {
    if (!open || !detailsRef.current) return;
    const node = detailsRef.current;
    const update = () => setDetailsHeight(node.offsetHeight);
    update(); const observer = new ResizeObserver(update); observer.observe(node);
    return () => observer.disconnect();
  }, [open, narrow]);
  const stageH = open ? (narrow ? openH + 30 + detailsHeight : Math.max(openH + 40, 340 * k)) : cardH + Math.max(26, 52 * k);

  const go = useCallback((dir) => setActive((a) => (a + dir + N) % N), [N]);

  /* keyboard (paused while the registration dialog is open) */
  useEffect(() => {
    if (modal) return undefined;
    const onKey = (e) => {
      if (document.querySelector(".topnav.open")) return;
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.target.closest?.("button,a,input,textarea,select")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);

    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, modal]);

  /* swipe / drag */
  const drag = useRef(null);
  const ignoreClickUntil = useRef(0);
  const onPointerDown = (e) => { if (!e.target.closest(".details")) drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const onPointerUp = (e) => {
    const start = drag.current; drag.current = null;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      ignoreClickUntil.current = performance.now() + 300; go(dx < 0 ? 1 : -1);
    }
  };
  const select = (i) => {
    if (performance.now() < ignoreClickUntil.current) return;
    setActive(i); setOpen(true);
    if (narrow) requestAnimationFrame(() => detailsRef.current?.scrollIntoView({block:"nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}));
  };
  const placeOf = (off) => {
    const a = Math.abs(off), sg = Math.sign(off), j = Math.min(a,2);
    let p = {x:0,y:cardH/2+14,w:cardW,h:cardH,r:0,s:1,o:1,br:1,bl:0,z:10-a};
    let hide = false;
    if (!open) {
      hide = a > (narrow ? 1 : 2);
      p.x = sg * (narrow ? cardW*.79*a : CLOSED.x[j]*k);
      p.y += narrow ? 10*a : [0,22,48][j]*k;
      p.r=sg*(narrow?6:7)*a; p.s=a?(narrow?.83:CLOSED.s[j]):1;
      p.br=a?(a===1?.65:.48):1; p.o=a>1?.8:1;
    } else if (!a) {
      p={x:narrow?0:-205*k,y:narrow?openH/2+2:stageH/2,w:openW,h:openH,r:0,s:1,o:1,br:1,bl:0,z:20};
    } else { hide=narrow||a>1;p.x=sg*510*k;p.y=stageH/2;p.s=.62;p.o=.48;p.br=.5;p.r=sg*9; }
    if(hide){p.o=0;p.x=sg*vw*.7;p.s=.6;}
    return {...p,hidden:hide};
  };

  const g = genres[active] || genres[0];
  useEffect(() => { activeGenre.current = g.id; }, [g.id]);
  const count = g.events.length;
  const mix = genreMix(g.events);
  const chipEvents = g.events.filter((e) => e.event_status).slice(0, narrow ? 3 : 4);
  const moreChips = Math.max(0, g.events.filter((e) => e.event_status).length - chipEvents.length);

  const petals = Array.from({ length: 12 }, (_,i) => ({id:i,left:(i*37.7)%100,dur:12+i%7,delay:-i*1.7,width:5+i%5,height:8+i%6,drift:(i%5-2)*24}));

  const metaItems = (
    <>
      {status === "ready" && count > 0 && (
        <span><TrophyIcon />{count} {count === 1 ? "event" : "events"}</span>
      )}
      {status === "ready" && mix && <span><UsersIcon />{mix}</span>}
      {status === "loading" && <span className="soft">Loading events…</span>}
      {status === "error" && (
        <span className="soft">
          Couldn’t load events ·{" "}
          <button type="button" className="linklike" onClick={loadEvents}>Retry</button>
        </span>
      )}
      {g.date && <span><CalendarIcon />{g.date}</span>}
      {g.venue && <span><PinIcon />{g.venue}</span>}
    </>
  );

  return (
    <div className="events-page" style={{ "--k": k }}>
      <div className="wallpaper" aria-hidden="true" />
      <div className="petals" aria-hidden="true">{petals.map(p => <span key={p.id} style={{left:`${p.left}%`,width:p.width,height:p.height,"--dur":`${p.dur}s`,"--delay":`${p.delay}s`,"--drift":`${p.drift}px`}} />)}</div>
      <div className="main">
        <h1 className="title">Events</h1>
        <div className={`stage-wrap ${open ? "is-open" : ""}`}>
          <div
            className={`stage ${open ? "open" : ""} ${narrow ? "narrow" : ""} ${ready ? "ready" : "pre"}`}
            style={{ height: stageH, "--open-h": `${openH}px` }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => { drag.current = null; }}
          >
            {genres.map((gr, i) => {
              const off = offsetOf(i, active);
              const p = placeOf(off);
              const shown = !ready ? { ...p, x: 0, s: 0.5, o: 0, r: 0 } : p;
              return (
                <Card
                  key={gr.id}
                  g={gr}
                  pos={shown}
                  open={open}
                  isActive={i === active}
                  delay={intro ? `${Math.min(Math.abs(off), 3) * 90}ms` : "0ms"}
                  onSelect={() => select(i)}
                />
              );
            })}

            {/* details panel */}
            <article ref={detailsRef} className={`details ${open ? "show" : ""}`} aria-hidden={!open} inert={!open}>
              <div className="details-body" key={g.id}>
                <h2 className="d-item" style={{ "--i": 0 }}>{g.name}</h2>

                <div className="meta d-item" style={{ "--i": 2 }}>{metaItems}</div>
                <p className="tagline d-item" style={{ "--i": 3 }}>{g.tagline}</p>
                <p className="desc d-item" style={{ "--i": 4 }}>{g.desc}</p>
                {chipEvents.length > 0 && (
                  <div className="chips d-item" style={{ "--i": 5 }}>
                    {chipEvents.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className={`chip ${registeredIds.has(Number(e.id)) ? "done" : ""}`}
                        tabIndex={open ? 0 : -1}
                        onClick={() => setModal({ eventId: e.id })}
                      >
                        {e.name.trim()}
                      </button>
                    ))}
                    {moreChips > 0 && (
                      <button type="button" className="chip more" tabIndex={open ? 0 : -1} onClick={() => setModal({ eventId: null })}>
                        +{moreChips} more
                      </button>
                    )}
                  </div>
                )}
                <div className="actions d-item" style={{ "--i": 6 }}>
                  <button
                    type="button"
                    className="btn"
                    tabIndex={open ? 0 : -1}
                    disabled={status === "loading" && count === 0}
                    onClick={() => setModal({ eventId: null })}
                  >
                    Explore &amp; Register
                    <ArrowRight />
                  </button>
                  <button type="button" className="btn ghost" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                    Back to events
                  </button>
                </div>
              </div>
            </article>
          </div>

          <div className="controls">
            <button type="button" className="arrow prev" aria-label="Previous genre" onClick={() => go(-1)}><Chevron dir="r" /></button>
            <div className="dots" role="tablist" aria-label="Choose genre">
              {genres.map((gr,i) => <button type="button" key={gr.id} role="tab" aria-selected={i===active} aria-label={gr.name} tabIndex={i===active?0:-1} onClick={() => setActive(i)} onKeyDown={e => { if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); const n=e.key==="Home"?0:e.key==="End"?N-1:wrap(i+(e.key==="ArrowRight"?1:-1)); setActive(n); e.currentTarget.parentElement.children[n]?.focus(); }} />)}
            </div>
            <button type="button" className="arrow next" aria-label="Next genre" onClick={() => go(1)}><Chevron dir="r" /></button>
          </div>
          {!open && <p className="caption">{g.tagline}</p>}
        </div>
      </div>

      {modal && (
        <RegisterModal
          genre={g}
          status={status}
          initialEventId={modal.eventId}
          session={session}
          registeredIds={registeredIds}
          markRegistered={markRegistered}
          markUnregistered={markUnregistered}
          onRetry={loadEvents}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
