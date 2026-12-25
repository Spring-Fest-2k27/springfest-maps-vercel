"use client";
import "./theme.css";
import { Suspense, lazy, memo, useCallback, useEffect, useRef, useState } from "react";

import "./EventsCarousel.css";
import { ICONS, ArrowRight } from "./icons";
import { buildGenres, placeholderGenres } from "./genres";
import { captureTokenFromUrl, getSession } from "./auth";
import { extractRegisteredIds, fetchGenres, fetchRegistered } from "./api";

/* the dialog (and its artwork) is only needed on click: load it in the background, not up front */
const loadModal = () => import("./RegisterModal");
const RegisterModal = lazy(loadModal);
const MODAL_ART = ["/events/modal-stage.webp", "/events/modal-roof.webp"];

const CACHE_KEY = "sf-events-cache-v1";
const readCache = () => {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    return c && Array.isArray(c.list) && c.list.length ? c.list : null;
  } catch {
    return null;
  }
};
const writeCache = (list) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), list }));
  } catch {
    /* storage full / blocked: not fatal */
  }
};

const sameSession = (a, b) => (a && a.token) === (b && b.token) && (a && a.expired) === (b && b.expired);
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 900));

/* ------------------------------------------------------------------ */
/*  One slide on the board                                             */
/* ------------------------------------------------------------------ */
const Banner = memo(function Banner({ g }) {
  if (g.banner) {
    return <img className="banner-img" src={g.banner} alt={g.name} draggable={false} decoding="async" />;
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
});

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function EventsCarousel() {
  /* first render must match the prerendered page, so the cached list is only read in loadEvents */
  const [genres, setGenres] = useState(placeholderGenres);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [active, setActive] = useState(0);
  const [modal, setModal] = useState(false);
  const [session, setSession] = useState(() => {
    captureTokenFromUrl();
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

  /* ---------- events from the API (cached copy shows instantly, then refreshes quietly) ---------- */
  const loadEvents = useCallback(async () => {
    const cached = readCache();
    if (cached) {
      setGenres(buildGenres(cached));
      setStatus("ready");
    } else {
      setStatus((s) => (s === "ready" ? s : "loading"));
    }
    try {
      const list = await fetchGenres();
      if (!list.length) throw new Error("empty");
      writeCache(list);
      setGenres(buildGenres(list));
      setActive((a) => (a < list.length ? a : 0));
      setStatus("ready");
    } catch {
      setStatus((s) => (s === "ready" ? s : "error"));
    }
  }, []);
  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  /* warm up the dialog + the neighbouring banners once the page is idle */
  useEffect(() => {
    const id = idle(() => {
      loadModal();
      MODAL_ART.forEach((src) => {
        const i = new Image();
        i.src = src;
      });
    });
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  useEffect(() => {
    [-2, -1, 1, 2].forEach((d) => {
      const gr = genres[(((active + d) % N) + N) % N];
      if (gr && gr.banner) {
        const i = new Image();
        i.src = gr.banner;
      }
    });
  }, [active, genres, N]);

  /* ---------- session (login happens elsewhere; we just read the token) ---------- */
  useEffect(() => {
    const sync = () => setSession((s) => {
      const n = getSession();
      return sameSession(s, n) ? s : n;
    });
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  /* ---------- which events is the user already in? ---------- */
  const refreshRegistered = useCallback(async () => {
    if (!session || session.expired) return;
    const byId = new Map();
    genres.forEach((g) => g.events.forEach((e) => byId.set(Number(e.id), e)));
    if (!byId.size) return;
    try {
      const json = await fetchRegistered(session.token);
      const { ids, count } = extractRegisteredIds(json, byId);
      if (ids.size || count === 0) setRegisteredIds(ids);
      else console.warn("registered_events: response shape not recognised", json);
    } catch {
      /* not fatal – the register call reports "already registered" if so */
    }
  }, [session, genres]);

  const registeredFor = useRef(null);
  useEffect(() => {
    /* once per login, after the events are known */
    const key = session && !session.expired ? session.token : null;
    if (status === "ready" && key && registeredFor.current !== key && genres.some((g) => g.events.length)) {
      registeredFor.current = key;
      refreshRegistered();
    }
  }, [status, session, genres, refreshRegistered]);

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
  const openModal = () => {
    if (drag.current.moved) return;
    setModal(true);
  };

  const g = genres[active] || genres[0];
  const hasEvents = g.events.length > 0;

  return (
    <div className="events-page">
      <h1 className="sr-only">Events</h1>

      {/* ---------- gate + board + neighbouring genre cards (all positioned in % of the gate artwork) ---------- */}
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
          onClick={openModal}
          onPointerEnter={loadModal}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setModal(true);
            }
          }}
        >
          {/* only the current banner and its two neighbours exist in the page */}
          {genres.map((gr, i) => {
            const off = offsetOf(i, active);
            if (Math.abs(off) > 1) return null;
            const cls = off === 0 ? "is-active" : off < 0 ? "is-before" : "is-after";
            return (
              <div key={gr.id} className={`slide ${cls}`} aria-hidden={off !== 0}>
                <Banner g={gr} />
              </div>
            );
          })}
          <span className="sweep" key={active} aria-hidden="true" />
        </div>

        {/* the genres on either side of the current one: tap a card to bring it to the board */}
        {N > 1 &&
          [-1, 1].map((dir) => {
            const gr = genres[(active + dir + N) % N];
            return (
              <button
                key={dir}
                type="button"
                className={`side-card ${dir < 0 ? "side-prev" : "side-next"}`}
                aria-label={`${dir < 0 ? "Previous" : "Next"} genre: ${gr.name}`}
                onClick={() => go(dir)}
              >
                <span className="side-art" key={gr.id}>
                  <Banner g={gr} />
                </span>
              </button>
            );
          })}
      </div>

      {/* ---------- register + dots ---------- */}
      <footer className="dock">
        {status === "error" && (
          <p className="dock-note">
            Couldn’t load events ·{" "}
            <button type="button" className="linklike" onClick={loadEvents}>
              Retry
            </button>
          </p>
        )}
        <div className="cta-row">
          <button type="button" className="step step-prev" aria-label="Previous genre" onClick={() => go(-1)}>
            <ArrowRight />
          </button>
          <button
            type="button"
            className="btn primary cta"
          disabled={status === "loading" && !hasEvents}
          onPointerEnter={loadModal}
          onTouchStart={loadModal}
          onClick={() => setModal(true)}
        >
          Explore &amp; Register
        </button>
        <button type="button" className="step" aria-label="Next genre" onClick={() => go(1)}>
          <ArrowRight />
        </button>
        </div>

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
        <Suspense fallback={null}>
          <RegisterModal
            genre={g}
            status={status}
            session={session}
            registeredIds={registeredIds}
            markRegistered={markRegistered}
            markUnregistered={markUnregistered}
            onRetry={loadEvents}
            onClose={() => setModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
