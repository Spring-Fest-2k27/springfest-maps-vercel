"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ICONS, TrophyIcon, UsersIcon, ArrowRight } from "./icons";
import { buildGenres, genreMix, placeholderGenres } from "./genres";
import { getSession } from "./auth";
import { extractRegisteredIds, fetchGenres, fetchRegistered } from "./api";
import RegisterModal from "./RegisterModal";

/* ------------------------------------------------------------------ */
/*  One slide on the board                                             */
/* ------------------------------------------------------------------ */
function Banner({ g, eager }) {
  if (g.banner) {
    return (
      <img
        className="banner-img"
        src={g.banner}
        alt={g.name}
        draggable={false}
        decoding="async"
        loading={eager ? "eager" : "lazy"}
      />
    );
  }
  /* no artwork for this genre: same navy + gold board, generated */
  return (
    <div className="banner-fallback" role="img" aria-label={g.name}>
      <span className="bf-frame" />
      <span className="bf-corner tl" />
      <span className="bf-corner tr" />
      <span className="bf-corner bl" />
      <span className="bf-corner br" />
      <b className="bf-title">{g.name}</b>
      <span className="bf-icon">{ICONS[g.icon] || ICONS.star}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function EventsCarousel() {
  const [genres, setGenres] = useState(placeholderGenres);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [active, setActive] = useState(0);
  const [modal, setModal] = useState(null); // { eventId: number | null }
  const [session, setSession] = useState(() => {
    return getSession();
  });
  const [registeredIds, setRegisteredIds] = useState(() => new Set());

  const N = genres.length;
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
      setGenres(buildGenres(list));
      setActive(0);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void loadEvents(), 0);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);

  /* ---------- session (login happens elsewhere; we just read the token) ---------- */
  useEffect(() => {
    const sync = () => setSession(getSession());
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
      else console.warn("registered_events: response shape not recognised", json);
    } catch {
      /* not fatal – the register call reports "already registered" if so */
    }
  }, [session, eventsById]);

  useEffect(() => {
    if (status !== "ready") return;
    const timer = window.setTimeout(() => void refreshRegistered(), 0);
    return () => window.clearTimeout(timer);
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

  /* ---------- navigation ---------- */
  const go = useCallback((dir) => setActive((a) => (a + dir + N) % N), [N]);

  /* keyboard (paused while the registration dialog is open) */
  useEffect(() => {
    if (modal) return undefined;
    const onKey = (e) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, modal]);

  /* swipe / drag on the board */
  const drag = useRef({ x: 0, moved: false });
  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, moved: false };
  };
  const onPointerUp = (e) => {
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 45) {
      drag.current.moved = true;
      go(dx < 0 ? 1 : -1);
      setTimeout(() => (drag.current.moved = false), 80);
    }
  };
  const openGenre = () => {
    if (drag.current.moved) return;
    setModal({ eventId: null });
  };

  const g = genres[active] || genres[0];
  const count = g.events.length;
  const mix = genreMix(g.events);

  return (
    <div className="events-page">
      <h1 className="sr-only">Events</h1>

      {/* ---------- gate + board + arrows (all positioned in % of the gate artwork) ---------- */}
      <div className="frame">
        <picture>
          <source media="(orientation: portrait)" srcSet="/events/gate-mobile.webp" />
          <img className="gate" src="/events/gate.webp" alt="" draggable={false} decoding="async" fetchPriority="high" />
        </picture>
        <div className="gate-glow" aria-hidden="true" />

        <div
          className="board"
          role="button"
          tabIndex={0}
          aria-roledescription="carousel"
          aria-label={`${g.name} – open events and register`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onClick={openGenre}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setModal({ eventId: null });
            }
          }}
        >
          {genres.map((gr, i) => {
            const off = offsetOf(i, active);
            const cls = off === 0 ? "is-active" : off < 0 ? "is-before" : "is-after";
            return (
              <div key={gr.id} className={`slide ${cls} ${Math.abs(off) > 1 ? "far" : ""}`} aria-hidden={off !== 0}>
                <Banner g={gr} eager={Math.abs(off) <= 1} />
              </div>
            );
          })}
          <span className="sweep" key={active} aria-hidden="true" />
        </div>

        <button type="button" className="arrow arrow-left" aria-label="Previous genre" onClick={() => go(-1)}>
          <img src="/events/arrow-left.png" alt="" draggable={false} />
        </button>
        <button type="button" className="arrow arrow-right" aria-label="Next genre" onClick={() => go(1)}>
          <img src="/events/arrow-right.png" alt="" draggable={false} />
        </button>
      </div>

      {/* ---------- info + register + dots ---------- */}
      <footer className="dock">
        <div className="dock-info" key={g.id}>
          <p className="tagline">{g.tagline}</p>
          <div className="meta">
            {status === "ready" && count > 0 && (
              <span>
                <TrophyIcon />
                {count} {count === 1 ? "event" : "events"}
              </span>
            )}
            {status === "ready" && mix && (
              <span>
                <UsersIcon />
                {mix}
              </span>
            )}
            {status === "loading" && <span className="soft">Loading events…</span>}
            {status === "error" && (
              <span className="soft">
                Couldn’t load events ·{" "}
                <button type="button" className="linklike" onClick={loadEvents}>
                  Retry
                </button>
              </span>
            )}
          </div>
          <p className="desc">{g.desc}</p>
        </div>

        <button
          type="button"
          className="btn primary cta"
          disabled={status === "loading" && count === 0}
          onClick={() => setModal({ eventId: null })}
        >
          Explore &amp; Register
          <ArrowRight />
        </button>

        <div className="dots" role="tablist" aria-label="Choose genre">
          {genres.map((gr, i) => (
            <button
              key={gr.id}
              role="tab"
              type="button"
              aria-selected={i === active}
              aria-label={gr.name}
              className={i === active ? "on" : ""}
              onClick={() => setActive(i)}
            />
          ))}
        </div>
      </footer>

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
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
