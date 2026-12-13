"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";

/* ------------------------------------------------------------------ */
/*  DATA – edit freely. Add `img: "/events/dance.jpg"` to any event    */
/*  to use your own artwork on its card; otherwise a themed fallback   */
/*  (moon + silhouette on the background art) is drawn.                */
/* ------------------------------------------------------------------ */
const EVENTS = [
  {
    id: "dance",
    name: "Dance",
    date: "24 Oct – 25 Oct",
    venue: "Open Air Theatre",
    tagline: "Move. Flow. Celebrate.",
    desc: "Rhythm, grace and raw energy collide on one stage. From classical forms to high-voltage street battles, Dance turns every beat into a story told with the body.",
    focus: "18% 70%",
  },
  {
    id: "music",
    name: "Music",
    date: "25 Oct – 26 Oct",
    venue: "Amphitheatre",
    tagline: "Feel the sound.",
    desc: "Bands, soloists and orchestras take over the night. Strings, drums and voices rise together in a two-day celebration of every genre you can imagine.",
    focus: "35% 55%",
  },
  {
    id: "dramatics",
    name: "Dramatics",
    date: "24 Oct – 26 Oct",
    venue: "Main Stage",
    tagline: "Act. Perform. Inspire.",
    desc: "Step into the spotlight and witness stories come alive. From powerful performances to compelling narratives, Dramatics brings emotions, imagination and expression together.",
    focus: "82% 30%",
  },
  {
    id: "literary",
    name: "Literary",
    date: "25 Oct",
    venue: "Lecture Hall Complex",
    tagline: "Words that wake the night.",
    desc: "Debates, poetry slams, quizzes and storytelling sessions for those who think in sentences. Bring your voice and let the written word take the lead.",
    focus: "62% 20%",
  },
  {
    id: "film",
    name: "Film Fest",
    date: "26 Oct",
    venue: "Main Auditorium",
    tagline: "Lights. Camera. Crimson.",
    desc: "A curated screening of short films, documentaries and student productions, followed by an open conversation with the filmmakers behind them.",
    focus: "70% 75%",
  },
];

const NAV = [
  ["/", "Home"], ["/events", "Events"], ["/schedule", "Schedule"],
  ["/gallery", "Gallery"], ["/aftermovie", "Aftermovie"],
  ["/accommodation", "Accommodation"], ["/merch", "Merch"],
  ["/faq", "FAQ"], ["/sponsors", "Sponsors"], ["/our-team", "Our Team"],
];
const N = EVENTS.length;
const PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i, left: (i * 37.3 + 4) % 100, dur: 12 + (i * 3.7) % 14,
  delay: -(i * 2.73 % 20), size: 7 + (i * 4.1) % 9,
  drift: -120 + (i * 73.7) % 240,
}));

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

const wrap = (i) => ((i % N) + N) % N;
const offsetOf = (i, active) => {
  let d = i - active;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  return d;
};

/* ------------------------------------------------------------------ */
/*  Small hooks                                                        */
/* ------------------------------------------------------------------ */
function subscribeViewport(callback) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}
function getViewport() { return `${window.innerWidth},${window.innerHeight}`; }
function getServerViewport() { return "1440,900"; }
function useViewport() {
  const [w, h] = useSyncExternalStore(subscribeViewport, getViewport, getServerViewport).split(",").map(Number);
  return { w, h };
}

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
const Svg = ({ children }) => (
  <svg
    viewBox="0 0 100 100"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const ART = {
  dance: (
    <Svg>
      <circle cx="50" cy="20" r="6" fill="currentColor" />
      <path d="M50 29C47 44 53 54 50 62M50 36C38 31 32 25 27 14M50 36C62 32 70 28 77 19M50 62C43 74 37 82 27 87M50 62C60 70 68 73 77 68" />
    </Svg>
  ),
  music: (
    <Svg>
      <ellipse cx="40" cy="66" rx="22" ry="18" transform="rotate(-40 40 66)" fill="rgba(255,60,60,.25)" />
      <ellipse cx="56" cy="50" rx="12" ry="10" transform="rotate(-40 56 50)" fill="rgba(255,60,60,.25)" />
      <circle cx="46" cy="60" r="4.5" />
      <path d="M62 44L86 14M82 10L92 20" strokeWidth="4.5" />
    </Svg>
  ),
  dramatics: (
    <Svg>
      <path d="M0 100V82L26 78L40 66L54 71L68 62L100 66V100Z" fill="currentColor" opacity=".55" />
      <circle cx="52" cy="30" r="4.5" fill="currentColor" />
      <path d="M52 36L50 62" strokeWidth="4.5" />
      <path d="M52 40C64 42 78 52 88 46C82 58 66 62 52 60Z" fill="rgba(255,60,60,.45)" />
      <path d="M50 62L44 70M50 62L58 68" />
    </Svg>
  ),
  literary: (
    <Svg>
      <path d="M50 74C40 66 24 66 12 70V42C24 38 40 38 50 46Z" fill="rgba(255,60,60,.2)" />
      <path d="M50 74C60 66 76 66 88 70V42C76 38 60 38 50 46Z" fill="rgba(255,60,60,.2)" />
      <path d="M88 8C70 16 58 34 54 56C68 50 82 34 88 8Z" fill="rgba(255,60,60,.5)" />
      <path d="M54 56L46 74" />
    </Svg>
  ),
  film: (
    <Svg>
      <circle cx="37" cy="24" r="11" />
      <circle cx="63" cy="24" r="11" />
      <rect x="26" y="38" width="42" height="24" rx="3" fill="rgba(255,60,60,.25)" />
      <path d="M68 44L86 37V63L68 56Z" />
      <path d="M42 62L32 92M54 62V92M64 62L76 92" />
    </Svg>
  ),
};

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
);
const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: dir === "l" ? "scaleX(-1)" : undefined }}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
const Ornament = () => (
  <span className="ornament" aria-hidden="true">
    <i />
    <b />
    <i />
  </span>
);

/* ------------------------------------------------------------------ */
/*  Card                                                               */
/* ------------------------------------------------------------------ */
function Card({ ev, pos, open, isActive, delay, onSelect }) {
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

  const cls = [
    "card",
    isActive && "is-active",
    open && "is-open",
    pos.hidden && "is-hidden",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={cls}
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
        aria-label={`${ev.name} – ${open && isActive ? "details open" : "open details"}`}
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
              backgroundImage: ev.img ? `url(${ev.img})` : "url(/events/background.png)",
              backgroundPosition: ev.img ? "center" : ev.focus,
            }}
          />
          {!ev.img && (
            <>
              <div className="moon" />
              <div className={`icon icon-${ev.id}`}>{ART[ev.id]}</div>
            </>
          )}
          <div className="art-shade" />
        </div>
        <div className="shine" />
        <div className="label">
          <span>{ev.name}</span>
          <Ornament />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function EventsCarousel() {
  const [active, setActive] = useState(2);
  const [menuOpen, setMenuOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [intro, setIntro] = useState(true);
  const [ready, setReady] = useState(false);
  const { w: vw, h: vh } = useViewport();

  /* intro: cards fan out from the centre once */
  useEffect(() => {
    const a = requestAnimationFrame(() => setReady(true));
    const t = setTimeout(() => setIntro(false), 1600);
    return () => {
      cancelAnimationFrame(a);
      clearTimeout(t);
    };
  }, []);

  /* responsive metrics – sized from the real viewport so the layout
     fills the screen instead of sitting at the top */
  const narrow = vw < 1000;
  const u = narrow ? 1 : Math.min(1.35, Math.max(1, vw / 1300)); // UI scale
  const TOP = narrow ? 140 : 150 * u; // header + title block
  const DOTS = 56;
  const CAP = 100; // mobile caption under the dots

  let k, cardW, cardH, openW, openH, stageH;
  if (!narrow) {
    const avail = vh - TOP - DOTS - 40;
    k = Math.max(0.7, Math.min(1.7, vw / 1230, avail / 405));
    cardW = 250 * k;
    cardH = 275 * k;
    openW = 460 * k;
    openH = 330 * k;
    stageH = open ? openH + 70 * k : cardH + 120 * k;
  } else {
    const avail = Math.max(vh - TOP - DOTS - 16, 360);
    const cw = Math.min(vw * 0.66, 380);
    cardH = Math.max(180, Math.min(cw * 1.5, avail - CAP - 40));
    cardW = Math.min(cw, cardH / 1.15);
    k = cardW / 250;
    openW = Math.min(vw - 32, 520);
    openH = Math.max(170, Math.min(openW * 0.8, avail - 360));
    stageH = open ? openH + (vw < 420 ? 420 : 380) : cardH + 40;
  }
  const wrapH = stageH + DOTS + (narrow && !open ? CAP : 0);

  const go = useCallback((dir) => setActive((a) => wrap(a + dir)), []);

  /* keyboard */
  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && (e.target.closest("nav") || e.target.matches("input, select, textarea, [contenteditable=true]"))) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") { setOpen(false); setMenuOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /* swipe / drag */
  const drag = useRef({ x: 0, moved: false, down: false });
  const resetDrag = useRef(null);
  useEffect(() => () => clearTimeout(resetDrag.current), []);
  const onPointerDown = (e) => {
    if (e.target.closest(".details")) return;
    drag.current = { x: e.clientX, moved: false, down: true };
  };
  const onPointerUp = (e) => {
    if (!drag.current.down) return;
    drag.current.down = false;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 55) {
      drag.current.moved = true;
      go(dx < 0 ? 1 : -1);
      clearTimeout(resetDrag.current);
      resetDrag.current = setTimeout(() => (drag.current.moved = false), 60);
    }
  };

  const select = (i) => {
    if (drag.current.moved) return;
    setActive(i);
    setOpen(true);
  };

  /* positions */
  const placeOf = (off) => {
    const a = Math.abs(off);
    const sg = Math.sign(off);
    const hiddenBase = {
      x: sg * (narrow ? cardW * 1.6 : 560 * k), y: stageH / 2, r: 0, s: 0.6,
      o: 0, br: 0.4, bl: 0, w: cardW, h: cardH, z: 0, hidden: true,
    };

    if (!open) {
      if (narrow) {
        /* phone / tablet: one big card with the neighbours peeking in */
        if (a > 1) return hiddenBase;
        return {
          x: sg * cardW * 0.8 * a,
          y: cardH / 2 + 14 + 14 * a,
          r: sg * 6 * a,
          s: a ? 0.84 : 1,
          o: 1,
          br: a ? 0.55 : 1,
          bl: 0,
          w: cardW,
          h: cardH,
          z: 10 - a,
          hidden: false,
        };
      }
      return {
        x: sg * CLOSED.x[a] * k,
        y: cardH / 2 + 20 * k + CLOSED.y[a] * k,
        r: sg * CLOSED.r[a],
        s: CLOSED.s[a],
        o: CLOSED.o[a],
        br: CLOSED.br[a],
        bl: CLOSED.bl[a],
        w: cardW,
        h: cardH,
        z: 10 - a,
        hidden: false,
      };
    }

    if (off === 0) {
      return narrow
        ? { x: 0, y: openH / 2 + 8, r: 0, s: 1, o: 1, br: 1, bl: 0, w: openW, h: openH, z: 20, hidden: false }
        : { x: -215 * k, y: stageH / 2, r: 0, s: 1, o: 1, br: 1, bl: 0, w: openW, h: openH, z: 20, hidden: false };
    }
    if (narrow) return hiddenBase;

    const X = [0, 535, 690];
    return {
      x: sg * X[a] * k,
      y: stageH / 2 + (a - 1) * 18 * k,
      r: sg * (6 + a * 3),
      s: a === 1 ? 0.62 : 0.52,
      o: a === 1 ? 0.55 : 0.4,
      br: 0.5,
      bl: 3,
      w: cardW,
      h: cardH,
      z: 8 - a,
      hidden: false,
    };
  };

  /* arrows glide between "below the cards" and "screen edges" */
  const arrowTop = open
    ? narrow ? openH / 2 + 8 : stageH / 2
    : stageH + DOTS / 2;
  const arrowL = open ? (narrow ? "26px" : `${44 * u}px`) : `calc(50% - ${86 * u}px)`;
  const arrowR = open
    ? narrow ? "calc(100% - 26px)" : `calc(100% - ${44 * u}px)`
    : `calc(50% + ${86 * u}px)`;

  const ev = EVENTS[active];

  /* Deterministic petals avoid server/client hydration mismatches. */
  const petals = PETALS;

  return (
    <div className="events-page" style={{ "--k": k, "--u": u }}>
      {/* ---------- background ---------- */}
      <div className="bg" aria-hidden="true">
        <div className="moon-glow" />
      </div>
      <div className="bg-vignette" aria-hidden="true" />
      <div className="petals" aria-hidden="true">
        {petals.slice(0, narrow ? 8 : 18).map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 1.35,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--drift": `${p.drift}px`,
            }}
          />
        ))}
      </div>

      {/* ---------- header ---------- */}
      <header className="topbar">
        <Link className="logo" href="/" aria-label="Spring Fest home">
          <span>Crimson</span>
          <span>Coruscation</span>
        </Link>
        <button type="button" className="events-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="events-nav" onClick={() => setMenuOpen(v => !v)}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M4 6h16M4 12h16M4 18h16"}/></svg>
        </button>
        <nav id="events-nav" className={`nav ${menuOpen ? "nav-open" : ""}`} aria-label="Main navigation">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className={href === "/events" ? "on" : ""} aria-current={href === "/events" ? "page" : undefined} onClick={() => setMenuOpen(false)}>{label}</Link>
          ))}
        </nav>
      </header>

      {/* ---------- content ---------- */}
      <section className="main" aria-label="Festival events">
        <h1 className="title">
          Events
          <Ornament />
        </h1>

        <div
          className="stage-wrap"
          style={{ height: wrapH }}
        >
          <div
            className={`stage ${open ? "open" : ""} ${narrow ? "narrow" : ""} ${ready ? "ready" : "pre"}`}
            style={{ height: stageH, "--openH": `${openH}px` }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => { drag.current.down = false; }}
          >
            {EVENTS.map((e, i) => {
              const off = offsetOf(i, active);
              const p = placeOf(off);
              const pre = !ready;
              const shown = pre
                ? { ...p, x: 0, s: 0.5, o: 0, r: 0, y: p.y }
                : p;
              return (
                <Card
                  key={e.id}
                  ev={e}
                  pos={shown}
                  open={open}
                  isActive={i === active}
                  delay={intro ? `${Math.abs(off) * 90}ms` : "0ms"}
                  onSelect={() => select(i)}
                />
              );
            })}

            {/* details panel */}
            <article
              className={`details ${open ? "show" : ""}`}
              aria-hidden={!open}
            >
              <div className="details-body" key={active}>
                <h2 className="d-item" style={{ "--i": 0 }}>{ev.name}</h2>
                <div className="d-item" style={{ "--i": 1 }}><Ornament /></div>
                <div className="meta d-item" style={{ "--i": 2 }}>
                  <span><CalendarIcon />{ev.date}</span>
                  <span><PinIcon />{ev.venue}</span>
                </div>
                <p className="tagline d-item" style={{ "--i": 3 }}>{ev.tagline}</p>
                <p className="desc d-item" style={{ "--i": 4 }}>{ev.desc}</p>
                <div className="actions d-item" style={{ "--i": 5 }}>
                  <Link className="btn" href="/schedule" tabIndex={open ? 0 : -1}>
                    View Schedule
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 12h16M14 6l6 6-6 6" />
                    </svg>
                  </Link>
                  <button className="btn ghost" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                    Back to events
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* arrows */}
          <button
            className="arrow"
            aria-label="Previous event"
            style={{ top: arrowTop, left: arrowL }}
            onClick={() => go(-1)}
          >
            <Chevron dir="l" />
          </button>
          <button
            className="arrow"
            aria-label="Next event"
            style={{ top: arrowTop, left: arrowR }}
            onClick={() => go(1)}
          >
            <Chevron dir="r" />
          </button>

          {/* dots */}
          <div className="dots" role="tablist" aria-label="Choose event" style={{ top: stageH }}>
            {EVENTS.map((e, i) => (
              <button
                key={e.id}
                role="tab"
                aria-selected={i === active}
                aria-label={e.name}
                className={i === active ? "on" : ""}
                onClick={() => setActive(i)}
              />
            ))}
          </div>

          {/* mobile caption: fills the space under the dots */}
          <div
            className={`caption ${narrow && !open ? "show" : ""}`}
            style={{ top: stageH + DOTS }}
            aria-hidden={!(narrow && !open)}
          >
            <div className="cap-body" key={active}>
              <p className="cap-tag">{ev.tagline}</p>
              <div className="meta cap-meta">
                <span><CalendarIcon />{ev.date}</span>
                <span><PinIcon />{ev.venue}</span>
              </div>
              <p className="cap-hint">Tap the card for details</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
