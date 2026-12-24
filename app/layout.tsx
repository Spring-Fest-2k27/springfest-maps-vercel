"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeShellProvider, type View } from "./home-shell-context";
import { flushPendingToast, type ToastType } from "./toast";

const links: [string, string, boolean?][] = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/schedule", "Schedule"],
  ["/gallery", "Gallery"],
  ["/aftermovie", "Aftermovies"],
  ["/artist", "Artists"],
  ["/accommodation", "Accommodation"],
  ["/merch", "Merch"],
  ["/faq", "FAQ"],
  ["https://sponsors.springfest.in/", "Sponsors", true],
  ["https://teams.springfest.in/", "Our Team", true],
];

/* ======================= TOASTS ======================= */
function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; type: ToastType }[]>([]);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lastId = 0;
    const timers: number[] = [];
    const onToast = (e: Event) => {
      const { message, type = "success" } = (e as CustomEvent<{ message?: string; type?: ToastType }>).detail || {};
      if (!message) return;
      const id = ++lastId;
      setItems((list) => [...list.filter((t) => t.message !== message), { id, message, type }].slice(-3));
      // Re-opening the popover puts it above any <dialog> or Razorpay overlay opened since the last toast.
      const el = box.current;
      if (el?.showPopover) {
        if (el.matches(":popover-open")) el.hidePopover();
        el.showPopover();
      }
      timers.push(window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), type === "error" ? 6000 : 4000));
    };
    window.addEventListener("sf-toast", onToast);
    flushPendingToast();
    return () => { window.removeEventListener("sf-toast", onToast); timers.forEach((t) => clearTimeout(t)); };
  }, []);

  return (
    <div ref={box} popover="manual" className="sf-toasts" aria-live="polite">
      {items.map((t) => <div key={t.id} className={"sf-toast " + t.type}>{t.message}</div>)}
    </div>
  );
}

/* ======================= TOP BAR ======================= */
function Topbar({ pathname, onHome }: { pathname: string; onHome: () => void }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!open) return;
      if (e.target instanceof Node && navRef.current && !navRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <header className={"topbar" + (pathname === "/" ? "" : " no-brands")}>
      {pathname === "/" && <div className="brands">
        <Link className="brand" href="/" onClick={onHome}>
          <img src="/assets/logo-springfest.webp" alt="Spring Fest" />
        </Link>
        <a className="brand" href="https://www.iitkgp.ac.in" target="_blank" rel="noreferrer">
          <img src="/assets/logo-iitkgp.webp" alt="IIT Kharagpur" />
        </a>
      </div>}
      <button ref={btnRef} className="nav-toggle" type="button" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <nav ref={navRef} className={"topnav" + (open ? " open" : "")} id="topnav" aria-label="Main navigation" onClick={() => setOpen(false)}>
        {links.map(([href, label, external], i) => external ? (
          <a key={href} href={href} style={{ "--i": i } as React.CSSProperties} className="nav-link" target="_blank" rel="noreferrer">{label}</a>
        ) : (
          <Link key={href} href={href} style={{ "--i": i } as React.CSSProperties} className={"nav-link" + (pathname === href ? " active" : "")} onClick={href === "/" ? onHome : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}

/**
 * Measures the part of the screen a page can really use, for --app-h. Phone browsers with a bottom
 * toolbar can report the height as if their bars were hidden, so the smallest measurement wins.
 */
function useVisibleHeight() {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const measure = () => {
      const heights = [window.innerHeight, root.clientHeight];
      // the on-screen keyboard also shrinks this one, and pages should not squash while typing
      if (vv && !document.activeElement?.matches("input, textarea, select")) heights.push(vv.height * vv.scale);
      root.style.setProperty("--seen-h", `${Math.floor(Math.min(...heights))}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    vv?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      vv?.removeEventListener("resize", measure);
    };
  }, []);
}

/* ======================= ROOT LAYOUT ======================= */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [view, setView] = useState<View>("home"); // home | signin | signup | account
  const [notice, setNotice] = useState("");
  const isHome = pathname === "/";
  useVisibleHeight();

  const go = useCallback((v: View, msg = "") => {
    setNotice(msg);
    setView(v);
  }, []);

  useEffect(() => {
    if (pathname === "/" && new URLSearchParams(window.location.search).get("login") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(""); setView("signin");
      window.history.replaceState({}, "", "/");
    }
  }, [pathname]);

  const shellValue = useMemo(() => ({ view, notice, go }), [view, notice, go]);
  const mode = !isHome ? "page" : view === "home" ? "home" : "auth";

  return (
    <html lang="en">
      <head>
        <title>Spring Fest — IIT Kharagpur</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&family=Cinzel:wght@600;700&display=swap" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </head>
      <body>
        <HomeShellProvider value={shellValue}>
          <div className={"sf-shell sf-" + mode + (pathname === "/maps" ? " sf-maps-route" : pathname === "/events" ? " sf-events-route" : pathname === "/dashboard" ? " sf-dashboard-route" : pathname === "/schedule" ? " sf-schedule-route" : pathname === "/aftermovie" ? " sf-aftermovie-route" : pathname === "/faq" ? " sf-faq-route" : pathname === "/accommodation" ? " sf-accommodation-route" : pathname === "/artist" ? " sf-artist-route" : "")}>
            {mode !== "auth" && <Topbar pathname={pathname} onHome={() => go("home")} />}
            <main className={isHome ? "sf-home-content" : "sf-content"}>{children}</main>
            <Toaster />
          </div>
        </HomeShellProvider>
      </body>
    </html>
  );
}

/* ======================= STYLES ======================= */
const CSS = `
* { box-sizing: border-box; }
html, body { width:100%; min-height:100%; margin:0; }
:root { --app-h:var(--seen-h, 100vh); } /* the visible height, browser bars excluded: see useVisibleHeight */
@supports (height:100svh) { :root { --app-h:min(100svh, var(--seen-h, 100svh)); } }
body { min-height:100vh; background:#1a0000; color:#f3c77e; font-family:"Oswald","Arial Narrow",sans-serif; }
/* .sf-shell matters: Next keeps visited pages hidden in the document, so a page's own class would lock every later page too */
body:has(.sf-shell.sf-home) { overflow:hidden; }

.sf-shell {
  --gold:#f3c77e; --gold-bright:#ffe0a0; --red:#b51b1c; --red-hot:#e53a36;
  --line:rgba(224,119,91,.42); --glass:rgba(14,0,0,1); --field:rgba(10,0,0,.55); --err:#ff8a80;
  position:relative; min-height:100vh; color:var(--gold);
}
.sf-auth { position:relative; }
.sf-home-content { padding:0; margin:0; }
.sf-content { padding:100px 24px 48px; }

/* ---------- TOP BAR ---------- */
.sf-shell .topbar {
  position:absolute; top:0; left:0; right:0; z-index:5;
  display:flex; align-items:center; justify-content:space-between; gap:24px; padding:14px 34px; height:84px;
  background:linear-gradient(to bottom, rgba(12,0,0,.78), rgba(12,0,0,0));
}
.sf-shell .topbar.no-brands .topnav, .sf-shell .topbar.no-brands .nav-toggle { margin-left:auto; }
.sf-shell .brands { display:flex; align-items:center; gap:14px; flex:none; }
.sf-shell .brand { display:block; height:56px; flex:none; }
.sf-shell .brand img { display:block; height:100%; width:auto; }
.sf-shell .nav-toggle { display:none; }
.sf-shell .topnav { display:flex; align-items:center; gap:clamp(14px,1.9vw,30px); }
.sf-shell .nav-link {
  position:relative; padding:8px 0; color:var(--gold); text-decoration:none; text-transform:uppercase;
  font-size:15px; letter-spacing:.9px; white-space:nowrap; transition:color .2s, text-shadow .2s;
}
.sf-shell .nav-link::after {
  content:""; position:absolute; left:0; right:0; bottom:0; height:2px; border-radius:2px;
  background:linear-gradient(90deg, transparent, #e53a36, transparent); box-shadow:0 0 8px rgba(255,40,35,.7);
  transform:scaleX(0); transition:transform .25s ease;
}
.sf-shell .nav-link:hover { color:var(--gold-bright); text-shadow:0 0 10px rgba(255,120,60,.6); }
.sf-shell .nav-link:hover::after, .sf-shell .nav-link.active::after { transform:scaleX(1); }
.sf-shell .nav-link.active { color:var(--gold-bright); }

/* ---------- HOME ---------- */
.sf-home .frame {
  width:100%; height:100vh; min-height:100%; position:relative; display:block; overflow:hidden;
  background:transparent; isolation:isolate; box-shadow:inset 0 0 0 1px rgba(255,180,130,.07), 0 0 18px rgba(0,0,0,.16);
}
.sf-home .main-panel { --temple-x:50%; --tower:45; position:absolute; inset:0; z-index:1; }
.bg-art { --vh:100vh; --artW:max(100vw, var(--vh) * 1672 / 941); --artH:max(var(--vh), 100vw * 941 / 1672);
  position:fixed; width:var(--artW); height:var(--artH); left:calc((100vw - var(--artW)) / 2); top:calc((var(--vh) - var(--artH)) / 2); z-index:0; pointer-events:none; }
.bg-image { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.sf-glow, .sf-mist, .sf-moonglow { position:absolute; transform:translate(-50%,-50%); mix-blend-mode:screen; border-radius:50%; aspect-ratio:1; }
.sf-glow { background:radial-gradient(closest-side, rgba(255,150,60,.7), rgba(255,110,40,.22) 50%, transparent); animation:sf-flicker 2.8s steps(1,end) infinite; }
.sf-mist { aspect-ratio:auto; background:radial-gradient(closest-side, rgba(170,235,255,.55), rgba(120,200,255,.18) 55%, transparent); animation:sf-breathe 4.6s ease-in-out infinite; }
.sf-moonglow { background:radial-gradient(closest-side, transparent 52%, rgba(255,218,150,.14) 59%, rgba(255,200,120,.45) 62%, rgba(255,130,60,.18) 76%, transparent 100%); animation:sf-halo 6s ease-in-out infinite; }
@keyframes sf-halo { 0%,100%{opacity:1} 50%{opacity:.65} }
@keyframes sf-flicker { 0%{opacity:1}12%{opacity:.78}24%{opacity:1}42%{opacity:.86}58%{opacity:1}72%{opacity:.7}86%{opacity:.95}100%{opacity:.82} }
@keyframes sf-breathe { 0%,100%{transform:translate(-50%,-50%) scale(1);filter:brightness(1)} 50%{transform:translate(-50%,-50%) scale(1.08);filter:brightness(1.25)} }
canvas.bg-image { opacity:0; }
/* top = 96px from the top of the screen, just below the 84px menu bar */
.sf-lantern { position:absolute; top:calc((var(--artH) - var(--vh)) / 2 + 96px); height:auto; transform-origin:top center; filter:drop-shadow(0 0 16px rgba(255,120,40,.55)); }
.sf-cloud { position:absolute; height:auto; opacity:.2; }
@media (prefers-reduced-motion:reduce) { .sf-glow, .sf-mist, .sf-moonglow { animation:none; } }
.sf-home .hero-mark { position:absolute; left:var(--temple-x); top:38%; transform:translate(-50%,-50%); width:min(35vw,500px); min-width:330px; z-index:2; }
.sf-home .hero-mark img { display:block; width:100%; height:auto; filter:drop-shadow(0 3px 10px rgba(20,2,12,.55)); }
.sf-home .divider { position:absolute; left:var(--temple-x); top:calc(37% + min(11.5vw,125px) + 6px); transform:translateX(-50%);
  width:min(36vw,380px); display:flex; align-items:center; gap:10px; z-index:2; }
.sf-home .divider::before, .sf-home .divider::after { content:""; flex:1; height:1px; background:linear-gradient(90deg, transparent, var(--gold)); }
.sf-home .divider::after { background:linear-gradient(270deg, transparent, var(--gold)); }
.sf-home .divider i { width:7px; height:7px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.7); }
.sf-home .bottom-area { position:absolute; left:var(--temple-x); bottom:25px; transform:translateX(-50%); z-index:2; display:flex; flex-direction:column; align-items:center; gap:22px; }

.sf-pay-card #sf-pay-title { margin-bottom:20px; }

/* ---------- HOME BUTTONS (painted scrolls) ---------- */
.home-actions { display:flex; justify-content:center; }
.scroll-btn { position:relative; width:310px; padding:0; border:0; background:none; cursor:pointer; -webkit-tap-highlight-color:transparent; transition:transform .3s cubic-bezier(.22,1,.36,1); }
.scroll-btn img { display:block; width:100%; height:auto; }
/* the middle of the cloth is a little below the middle of the picture */
.scroll-btn span { position:absolute; inset:9% 0 0; display:grid; place-items:center; font:700 28px/1 "Cinzel",Georgia,serif; color:#85090f; }
.scroll-btn.jade span { color:#ffe3ad; }
.scroll-btn:hover { transform:translateY(-3px); }
.scroll-btn:active { transform:translateY(1px) scale(.98); }
.scroll-btn:focus-visible { outline:2px solid #ffd36b; outline-offset:-2px; border-radius:12px; }

/* ---------- SOCIALS ---------- */
.sf-home .socials { display:flex; align-items:center; justify-content:center; gap:8px; }
.sf-home .socials a { color:#fff6de; background:#26060f; border:1.5px solid #f3c77e; width:46px; height:46px; display:grid; place-items:center; border-radius:50%; text-decoration:none; transition:background .2s, color .2s, transform .25s cubic-bezier(.22,1,.36,1); }
.sf-home .socials a:hover { background:#f0b24e; color:#2b0a08; transform:translateY(-3px); }
.sf-home .socials a:focus-visible { outline:2px solid #ffd36b; outline-offset:2px; }
.sf-home .socials svg { width:24px; height:24px; fill:currentColor; }
.sf-home .socials svg.stroke { fill:none; stroke:currentColor; stroke-width:1.8; }
.sf-home .socials svg .fill { fill:currentColor; stroke:none; }

/* ---------- AUTH (sign in / sign up / account) ---------- */
.sf-auth .shade { position:fixed; inset:0; z-index:0; pointer-events:none; background:radial-gradient(ellipse at 50% 50%, rgba(20,0,0,.5) 0%, rgba(20,0,0,.15) 75%); }
.sf-auth .wrap { position:relative; z-index:1; display:flex; justify-content:center; align-items:center; min-height:100vh; padding:80px 16px 40px; }
.sf-auth .acard { width:100%; max-width:440px; padding:30px 30px 26px; background:var(--glass); border:1px solid var(--line); border-radius:16px;
  backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); box-shadow:0 10px 40px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,180,130,.06); }
.sf-auth .acard.wide { max-width:900px; }
.sf-auth .alogo { display:block; width:190px; max-width:60%; margin:0 auto 6px; filter:drop-shadow(0 0 5px rgba(245,133,45,.2)); }
.sf-auth h1 { margin:0; text-align:center; font-weight:500; font-size:26px; letter-spacing:2.2px; text-transform:uppercase; color:var(--gold-bright); word-break:break-word; }
.sf-auth .divider { display:flex; align-items:center; gap:10px; margin:12px auto 20px; width:70%; }
.sf-auth .divider::before, .sf-auth .divider::after { content:""; flex:1; height:1px; background:linear-gradient(90deg, transparent, var(--gold)); }
.sf-auth .divider::after { background:linear-gradient(270deg, transparent, var(--gold)); }
.sf-auth .divider i { width:7px; height:7px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.7); }
.sf-auth form { display:grid; gap:16px; }
.sf-auth .grid { display:grid; grid-template-columns:1fr 1fr; gap:16px 18px; }
.sf-auth .full { grid-column:1/-1; }
.sf-auth .field label { display:block; margin-bottom:6px; font-size:13px; letter-spacing:1.4px; text-transform:uppercase; color:var(--gold-bright); opacity:.92; }
.sf-auth .field label .req { color:var(--red-hot); }
.sf-auth .field input, .sf-auth .field select, .sf-auth .field textarea { width:100%; height:44px; padding:0 14px; color:var(--gold-bright); font:400 16px "Oswald",sans-serif; letter-spacing:.4px;
  background:var(--field); border:1px solid var(--line); border-radius:10px; outline:none; transition:border-color .2s, box-shadow .2s; color-scheme:dark; }
.sf-auth .field textarea { height:auto; min-height:96px; padding:10px 14px; resize:vertical; line-height:1.4; }
.sf-auth .field input::placeholder, .sf-auth .field textarea::placeholder { color:rgba(243,199,126,.4); }
.sf-auth .field select option { background:#2a0000; color:var(--gold-bright); }
.sf-auth .field input:focus, .sf-auth .field select:focus, .sf-auth .field textarea:focus { border-color:var(--red-hot); box-shadow:0 0 10px rgba(255,40,35,.45); }
.sf-auth .field.invalid input, .sf-auth .field.invalid select, .sf-auth .field.invalid textarea { border-color:var(--err); }
.sf-auth .msg { min-height:0; margin-top:4px; font-size:12.5px; letter-spacing:.4px; color:var(--err); }
.sf-auth .pw { position:relative; } .sf-auth .pw input { padding-right:46px; }
.sf-auth .eye { position:absolute; right:4px; top:4px; width:36px; height:36px; display:grid; place-items:center; background:none; border:0; color:var(--gold); cursor:pointer; border-radius:8px; }
.sf-auth .eye:hover { color:var(--gold-bright); }
.sf-auth .eye svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.sf-auth .mobile { display:flex; gap:8px; }
.sf-auth .mobile .cc { flex:none; width:64px; height:44px; display:grid; place-items:center; background:var(--field); border:1px solid var(--line); border-radius:10px; color:var(--gold-bright); }
.sf-auth .strength { height:4px; border-radius:2px; background:rgba(255,255,255,.1); margin-top:7px; overflow:hidden; }
.sf-auth .strength i { display:block; height:100%; width:0; background:var(--red-hot); transition:width .25s, background .25s; }
.sf-auth .btn { height:48px; width:100%; cursor:pointer; text-transform:uppercase; letter-spacing:2.4px; font:500 17px "Oswald",sans-serif; color:#ffe9b8;
  background:radial-gradient(ellipse at 50% 35%, #c8171c, #8a0d12 75%); border:1px solid #f3c77e; border-radius:10px;
  box-shadow:0 0 0 3px rgba(243,199,126,.12), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.2); transition:.2s; }
.sf-auth .btn:hover { box-shadow:0 0 16px rgba(255,60,40,.6), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.25); transform:translateY(-1px); color:#fff; }
.sf-auth .btn:disabled { opacity:.6; cursor:not-allowed; transform:none; box-shadow:none; }
.sf-auth .btn.sm { display:inline-flex; align-items:center; justify-content:center; height:32px; width:auto; padding:0 14px; font-size:12.5px; letter-spacing:1.4px; margin-left:auto; text-decoration:none; }
.sf-auth .btn.google { display:flex; align-items:center; justify-content:center; gap:12px; background:var(--field); letter-spacing:1.2px; font-size:15px; border-color:var(--line); box-shadow:none; color:var(--gold-bright); }
.sf-auth .btn.google:hover { border-color:var(--red-hot); box-shadow:0 0 12px rgba(255,40,35,.4); }
.sf-auth .gbtn { display:flex; justify-content:center; min-height:44px; width:100%; }
.sf-auth .gbtn.disabled { opacity:.6; pointer-events:none; }
.sf-auth .or { display:flex; align-items:center; gap:12px; font-size:13px; letter-spacing:2px; color:rgba(243,199,126,.7); }
.sf-auth .or::before, .sf-auth .or::after { content:""; flex:1; height:1px; background:var(--line); }
.sf-auth .row { display:flex; justify-content:flex-end; margin-top:-6px; }
.sf-auth a.lnk { color:var(--gold); text-decoration:none; letter-spacing:.6px; font-size:14px; border-bottom:1px solid transparent; transition:.2s; }
.sf-auth a.lnk:hover { color:#fff; border-bottom-color:var(--red-hot); text-shadow:0 0 10px rgba(255,120,60,.6); }
.sf-auth .foot { text-align:center; margin-top:18px; font-size:15px; letter-spacing:.6px; color:rgba(243,199,126,.85); }
.sf-auth .foot a { color:var(--gold-bright); font-weight:500; margin-left:4px; text-decoration:none; border-bottom:1px solid var(--red-hot); }
.sf-auth .foot a:hover { color:#fff; }
.sf-auth .note { text-align:center; font-size:14px; letter-spacing:.5px; color:var(--gold); margin:-6px 0 14px; }
.sf-auth .note b { color:var(--gold-bright); font-weight:500; word-break:break-all; }
.sf-auth .hint { margin:0; text-align:center; font-size:12.5px; letter-spacing:.4px; color:rgba(243,199,126,.65); }
.sf-auth .ok { text-align:center; color:#9be7a6; font-size:14px; letter-spacing:.5px; }
.sf-auth .errbox { padding:10px 12px; border:1px solid var(--err); border-radius:10px; color:var(--err); background:rgba(255,80,60,.08); font-size:14px; letter-spacing:.4px; text-align:center; }

/* ---------- ACCOUNT ---------- */
.sf-auth .tabs { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; margin-bottom:20px; }
.sf-auth .tab { height:38px; padding:0 18px; cursor:pointer; text-transform:uppercase; letter-spacing:1.4px; font:500 13px "Oswald",sans-serif; color:var(--gold);
  background:var(--field); border:1px solid var(--line); border-radius:999px; transition:.2s; }
.sf-auth .tab:hover { color:var(--gold-bright); border-color:var(--red-hot); }
.sf-auth .tab.on { color:#3a0000; background:linear-gradient(160deg,#ffe7ae,#e3a94f 60%,#b9772a); border-color:var(--gold-bright); }
.sf-auth .profile-layout { display:grid; grid-template-columns:minmax(0, 1fr) 220px; gap:28px; align-items:start; }
.sf-auth .profile-aside { display:flex; flex-direction:column; align-items:center; gap:14px; padding:20px 16px; text-align:center;
  background:var(--field); border:1px solid var(--line); border-radius:14px; }
.sf-auth .profile-ev-btn { width:100%; height:40px; padding:0 12px; font-size:13px; letter-spacing:1.2px; }
.sf-auth .avatar-frame { width:138px; height:138px; border-radius:50%; padding:4px; overflow:hidden; flex:none;
  background:linear-gradient(145deg, #ffe7ae, #c9852f 55%, #7a1316);
  box-shadow:0 0 0 3px rgba(243,199,126,.12), 0 8px 24px rgba(0,0,0,.6); }
.sf-auth .avatar-frame img { display:block; width:100%; height:100%; border-radius:50%; object-fit:cover; background:#1e0305; }
.sf-auth .profile-meta { display:grid; gap:6px; justify-items:center; }
.sf-auth .profile-id { font-size:16px; font-weight:500; letter-spacing:1.4px; color:var(--gold-bright); }
.sf-auth .profile-role { padding:3px 12px; border-radius:999px; border:1px solid var(--line); font-size:11px; letter-spacing:1.2px; text-transform:uppercase; color:var(--gold); background:rgba(243,199,126,.07); }
.sf-auth .sf-barcode { width:100%; max-width:220px; padding:10px 8px 6px; border-radius:10px; background:#fff8ea;
  border:1px solid rgba(243,199,126,.7); box-shadow:inset 0 0 0 1px rgba(20,4,6,.08); }
.sf-auth .sf-barcode svg { display:block; width:100%; height:auto; }
.sf-auth .sf-barcode-text { display:block; margin-top:4px; color:#140406; font:600 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing:2.2px; }
.sf-auth .info { display:grid; grid-template-columns:1fr 1fr; gap:14px 18px; min-width:0; }
.sf-auth .info small { display:block; font-size:11.5px; letter-spacing:1.4px; text-transform:uppercase; opacity:.7; }
.sf-auth .info b { font-weight:400; font-size:16px; letter-spacing:.4px; color:var(--gold-bright); word-break:break-word; }
.sf-auth .sub { margin:26px 0 0; font-weight:500; font-size:16px; letter-spacing:1.8px; text-transform:uppercase; color:var(--gold-bright); }
.sf-auth .items { display:grid; gap:12px; margin-top:12px; }
.sf-auth .items .note { margin:0; }
.sf-auth .item { padding:14px 16px; background:var(--field); border:1px solid var(--line); border-radius:12px; }
.sf-auth .item h3 { margin:0 0 4px; font-weight:500; font-size:16px; letter-spacing:.8px; color:var(--gold-bright); word-break:break-word; }
.sf-auth .item p { margin:0 0 8px; font-size:14px; line-height:1.45; letter-spacing:.3px; word-break:break-word; }
.sf-auth .item p small { opacity:.7; text-transform:uppercase; letter-spacing:1px; }
.sf-auth .item .meta { display:flex; gap:10px; align-items:center; flex-wrap:wrap; font-size:12.5px; letter-spacing:.4px; opacity:.9; }
.sf-auth .badge { padding:2px 10px; border-radius:999px; font-size:12px; letter-spacing:1px; text-transform:uppercase; border:1px solid; }
.sf-auth .badge.prog { color:#ffd36b; border-color:#ffd36b; background:rgba(255,200,60,.1); }
.sf-auth .badge.res { color:#9be7a6; border-color:#9be7a6; background:rgba(110,220,140,.1); }
.sf-auth .badge.closed { color:#cbbba3; border-color:#cbbba3; background:rgba(200,190,170,.1); }
.sf-auth .reg-head { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:14px; }
.sf-auth .reg-actions-bar { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.sf-auth .ev-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; }
.sf-auth .ev-sub { margin:2px 0 0; font-size:13px; color:rgba(243,199,126,.8); letter-spacing:.4px; }
.sf-auth .ev-badges { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.sf-auth .ev-manage { display:grid; gap:12px; margin-top:12px; padding-top:12px; border-top:1px solid var(--line); }
.sf-auth .ev-members { list-style:none; margin:0; padding:0; display:grid; gap:8px; }
.sf-auth .ev-member { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 12px;
  border:1px solid rgba(224,119,91,.24); border-radius:10px; background:rgba(0,0,0,.3); }
.sf-auth .ev-member b { display:block; font-size:14px; font-weight:500; color:var(--gold-bright); }
.sf-auth .ev-member small { display:block; font-size:12px; opacity:.78; word-break:break-word; }
.sf-auth .ev-add-row { display:grid; grid-template-columns:1fr 1.4fr auto; gap:8px; align-items:center; }
.sf-auth .ev-add-row input { width:100%; height:36px; padding:0 12px; color:var(--gold-bright); font:400 14px "Oswald",sans-serif; letter-spacing:.4px;
  background:rgba(0,0,0,.45); border:1px solid var(--line); border-radius:8px; outline:none; }
.sf-auth .ev-add-row input:focus { border-color:var(--red-hot); }

/* ---------- HOMEPAGE PAYMENT MODAL ---------- */
.sf-pay-backdrop { position:fixed; inset:0; z-index:15; overflow-y:auto; overscroll-behavior:contain;
  display:flex; align-items:center; justify-content:center; padding:24px 16px;
  background:rgba(8,0,0,.78); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
/* the menu would otherwise sit on top of the close button */
.sf-shell.sf-home:has(.sf-pay-backdrop) > .topbar { visibility:hidden; }
.sf-pay-dialog { width:100%; max-width:620px; margin:auto; }
.sf-pay-card { position:relative; max-width:620px !important; }
.sf-pay-close { position:absolute; top:14px; right:14px; width:36px; height:36px; display:grid; place-items:center;
  border:1px solid var(--line); border-radius:50%; background:var(--field); color:var(--gold); font-size:22px; line-height:1; cursor:pointer; transition:.2s; }
.sf-pay-close:hover { color:var(--gold-bright); border-color:var(--red-hot); }
.sf-pay-warn { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:14px; }
.sf-pay-options { display:grid; grid-template-columns:1fr; gap:12px; margin-bottom:18px; }
.sf-pay-options.two { grid-template-columns:1fr 1fr; }
.sf-pay-opt { display:grid; gap:6px; padding:14px 16px; text-align:left; cursor:pointer; color:var(--gold);
  background:var(--field); border:1px solid var(--line); border-radius:12px; font-family:inherit; transition:.2s; }
.sf-pay-opt:hover { border-color:var(--red-hot); }
.sf-pay-opt.on { border-color:var(--gold-bright); background:linear-gradient(160deg, rgba(181,27,28,.35), rgba(40,4,6,.95));
  box-shadow:0 0 0 2px rgba(243,199,126,.16); }
.sf-pay-opt-head { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.sf-pay-opt b { font-weight:500; font-size:15px; letter-spacing:1.1px; text-transform:uppercase; color:var(--gold-bright); }
.sf-pay-opt small { font-size:12.5px; letter-spacing:.3px; opacity:.82; color:var(--gold); }
.sf-pay-success { display:grid; gap:10px; justify-items:center; padding:12px 14px; border:1px solid rgba(155,231,166,.45);
  border-radius:10px; background:rgba(110,220,140,.08); color:#9be7a6; text-align:center; font-size:14px; }
.sf-pay-success p { margin:0; }
.sf-pay-done { display:grid; gap:16px; }
.sf-pay-done .note { margin:0; overflow-wrap:anywhere; }

/* ---------- RESPONSIVE: tablets & phones (full-screen menu) ---------- */
@media (max-width:1180px) {
  .sf-shell .brands, .sf-shell .nav-toggle { position:relative; z-index:2; }
  .sf-shell .nav-toggle { display:grid; place-items:center; flex:none; width:46px; height:46px; padding:0; cursor:pointer;
    border-radius:50%; color:var(--gold-bright); border:1px solid var(--gold);
    background:radial-gradient(circle at 50% 35%, rgba(181,27,28,.9), rgba(60,0,0,.85));
    box-shadow:0 0 0 3px rgba(20,0,0,.6), 0 0 0 4px rgba(243,199,126,.35), 0 0 16px rgba(255,60,30,.45); }
  .sf-shell .nav-toggle svg { width:22px; height:22px; stroke:currentColor; stroke-width:2; fill:none; stroke-linecap:round; overflow:visible; }
  /* the bars close up like a folding fan, then snap open into a cross; closing plays it backwards */
  .sf-shell .nav-toggle path { transition:translate .18s ease-in .2s, rotate .22s ease-in, scale .2s ease-out .2s; }
  .sf-shell .nav-toggle path:nth-child(1) { transform-origin:12px 7px; }
  .sf-shell .nav-toggle path:nth-child(2) { transform-origin:20px 12px; scale:.62 1; }
  .sf-shell .nav-toggle path:nth-child(3) { transform-origin:12px 17px; }
  .sf-shell .nav-toggle[aria-expanded="true"] path { transition:translate .16s ease-in, rotate .5s cubic-bezier(.34,1.8,.5,1) .16s, scale .16s ease-in; }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(1) { translate:0 5px; rotate:45deg; }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(2) { scale:0 1; }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(3) { translate:0 -5px; rotate:-45deg; }
  .sf-shell .nav-toggle:active { transform:scale(.9); }
  .sf-shell .nav-toggle { transition:transform .25s cubic-bezier(.22,1,.36,1); }
  .sf-shell .nav-toggle:focus-visible { outline:2px solid #ffd36b; outline-offset:5px; }

  .sf-shell .topnav { position:fixed; inset:0; z-index:1; display:grid; gap:12px; grid-template-columns:repeat(2,minmax(0,1fr)); align-content:safe center;
    overflow-y:auto; overscroll-behavior:contain;
    padding:calc(84px + env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
    background:radial-gradient(ellipse 90% 50% at 50% 45%, rgba(181,27,28,.55), transparent 100%),
      repeating-linear-gradient(45deg, transparent 0 27px, rgba(243,199,126,.06) 27px 28px),
      repeating-linear-gradient(-45deg, transparent 0 27px, rgba(243,199,126,.06) 27px 28px), rgba(18,0,2,.97);
    /* opens as a circle growing out of the menu button */
    --at:calc(100% - 37px - env(safe-area-inset-right)) calc(38px + env(safe-area-inset-top));
    clip-path:circle(0 at var(--at)); visibility:hidden; transition:clip-path .38s cubic-bezier(.5,0,.75,0), visibility 0s .38s; }
  .sf-shell .topnav.open { clip-path:circle(150% at var(--at)); visibility:visible; transition:clip-path .65s cubic-bezier(.22,1,.36,1); }
  .sf-shell .topnav::before { content:"Crimson Coruscation"; grid-column:1/-1; justify-self:center; text-align:center; padding:0 8px 14px; margin-bottom:4px;
    font-family:"Cinzel",serif; font-weight:700; font-size:clamp(18px,6vw,28px); letter-spacing:1px; color:var(--gold-bright); text-shadow:0 0 14px rgba(255,90,30,.8);
    background:linear-gradient(90deg, transparent, var(--gold), transparent) bottom / 100% 1px no-repeat; }
  .sf-shell .nav-link { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; min-height:68px; padding:10px 6px; text-align:center; white-space:normal;
    font-family:"Cinzel",serif; font-weight:600; font-size:clamp(11px,3.4vw,15px); letter-spacing:.6px;
    background:linear-gradient(160deg, rgba(150,14,18,.75), rgba(55,0,2,.85)); border:1px solid rgba(243,199,126,.55); border-radius:14px;
    box-shadow:inset 0 0 0 3px rgba(30,0,0,.75), inset 0 0 0 4px rgba(243,199,126,.22), 0 6px 14px rgba(0,0,0,.35);
    transform-origin:50% 0; }
  .sf-shell .nav-link:last-child:nth-child(odd) { grid-column:1/-1; }
  .sf-shell .nav-link::after { content:none; }
  .sf-shell .nav-link::before { content:""; width:6px; height:6px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.9); }
  .sf-shell .nav-link.active { color:#3a0000; text-shadow:none; border-color:var(--gold-bright); background:linear-gradient(160deg,#ffe7ae,#e3a94f 60%,#b9772a); }
  .sf-shell .nav-link.active::before { background:#7a0000; box-shadow:none; }
  .sf-shell .nav-link:active { filter:brightness(1.3); }
  /* each plaque drops from its top edge and swings to rest */
  .sf-shell .topnav.open .nav-link { animation:sf-plaque .8s cubic-bezier(.3,.7,.4,1) both; animation-delay:calc(var(--i) * 38ms + .12s); }
  @keyframes sf-plaque { 0% { opacity:0; transform:perspective(520px) rotateX(-88deg); } 38% { opacity:1; transform:perspective(520px) rotateX(24deg); }
    62% { transform:perspective(520px) rotateX(-12deg); } 82% { transform:perspective(520px) rotateX(5deg); } 100% { transform:perspective(520px) rotateX(0); } }
  body:has(.topnav.open) { overflow:hidden !important; }
}
@media (max-height:500px) and (max-width:1180px) {
  .sf-shell .topnav { grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px; padding-top:calc(62px + env(safe-area-inset-top)); }
  .sf-shell .nav-link:last-child:nth-child(odd) { grid-column:auto; }
  .sf-shell .topnav::before { font-size:18px; padding-bottom:8px; }
  .sf-shell .nav-link { min-height:64px; padding:8px 2px; font-size:clamp(10px,1.5vw,13px); letter-spacing:.3px; }
}
@media (prefers-reduced-motion:reduce) {
  .sf-shell .topnav, .sf-shell .nav-link, .sf-shell .nav-toggle, .sf-shell .nav-toggle path { transition:none !important; animation:none !important; }
}

/* ---------- RESPONSIVE: phones & short screens (home stacks with flexbox) ---------- */
@media (max-width:760px), (max-height:500px) and (max-width:1180px) {
  html:has(.sf-shell.sf-home), body:has(.sf-shell.sf-home) { height:100%; min-height:0; overflow:hidden; overscroll-behavior:none; }
  .sf-shell.sf-home { height:100vh; height:100dvh; min-height:0; overflow:hidden; }
  .sf-shell > .sf-home-content, .sf-shell > .sf-home-content > .sf-home, .sf-shell > .sf-home { height:100%; }
  .sf-home .frame { height:100%; min-height:0; box-shadow:none; }
  .sf-home .main-panel { position:relative; inset:auto; height:100%; min-height:0; display:flex; flex-direction:column; align-items:center;
    padding:calc(76px + env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
  .bg-art { --vh:100lvh; }
  .sf-shell .topbar { height:calc(76px + env(safe-area-inset-top)); padding:calc(10px + env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 10px max(14px, env(safe-area-inset-left)); }
  .sf-shell .brand { width:44px; }
  .sf-home .hero-mark, .sf-home .divider, .sf-home .bottom-area { position:static; transform:none; }
  .sf-home .hero-mark { width:min(82vw,440px); min-width:0; margin-top:auto; }
  .sf-home .hero-mark img { max-height:42svh; object-fit:contain; }
  .sf-home .divider { width:min(60vw,320px); margin-top:14px; flex:none; }
  .sf-home .bottom-area { margin-top:auto; padding-top:24px; gap:18px; }
  .home-actions { flex-direction:column; align-items:center; }
  .scroll-btn { width:min(290px,78vw); }
  .scroll-btn + .scroll-btn { margin-top:-6px; }
  .sf-home .socials { gap:8px; }
  .sf-home .socials a { width:44px; height:44px; }
  .sf-home .socials svg { width:22px; height:22px; }

  .sf-auth .acard { padding:24px 18px 22px; }
  .sf-auth .grid, .sf-auth .info, .sf-auth .profile-layout { grid-template-columns:1fr; }
  .sf-auth .profile-aside { order:-1; padding:16px; }
  .sf-auth .profile-ev-btn { max-width:240px; }
  .sf-auth .ev-add-row { grid-template-columns:1fr; }
  .sf-pay-options.two { grid-template-columns:1fr; }
  .sf-auth .avatar-frame { width:116px; height:116px; }
  .sf-auth h1 { font-size:22px; }
}
@media (max-width:767px) { .bg-art { --artW:100vw; --artH:var(--vh); } }
/* Mobile art has its moon and waterfall elsewhere. --moonArtW is the width the image is drawn at under object-fit:cover (assumes a 941x1672 image). */
@media (max-width:767px) {
  .sf-moonglow, .sf-mist { --moonArtW:max(100vw, var(--vh) * 941 / 1672); }
  .sf-mist { top:calc(50% + var(--moonArtW) * .352) !important; width:calc(var(--moonArtW) * .4) !important; height:calc(var(--moonArtW) * .13) !important; }
  .sf-moonglow { left:calc(50% + var(--moonArtW) * .153) !important; top:calc(50% - var(--moonArtW) * .287) !important; width:calc(var(--moonArtW) * .555) !important; }
}
@media (max-width:760px) and (orientation:portrait) { .sf-home .hero-mark { width:min(64vw,380px); } }
@media (max-height:500px) and (max-width:1180px) {
  .sf-home .main-panel { padding-top:calc(58px + env(safe-area-inset-top)); padding-bottom:calc(8px + env(safe-area-inset-bottom)); }
  .sf-shell .topbar { height:calc(68px + env(safe-area-inset-top)); padding-top:calc(6px + env(safe-area-inset-top)); padding-bottom:6px; }
  .sf-shell .brand { width:36px; }
  .sf-home .hero-mark { width:auto; }
  .sf-home .hero-mark img { width:auto; max-width:60vw; height:36svh; max-height:none; margin:0 auto; }
  .sf-home .divider { margin-top:6px; }
  .sf-home .bottom-area { padding-top:8px; gap:4px; }
  .home-actions { flex-direction:row; }
  .scroll-btn { width:215px; }
  .scroll-btn + .scroll-btn { margin-top:0; }
  .scroll-btn span { font-size:20px; }
}
@media (max-width:640px) { .sf-auth .wrap { padding-top:84px; } }

/* ---------- touch: stop hover styles sticking ---------- */
@media (hover:none) {
  .sf-shell .nav-link:hover:not(.active) { color:var(--gold); text-shadow:none; }
  .sf-shell .nav-link:hover:not(.active)::after { transform:scaleX(0); }
}
.sf-auth .sf-stack { width:100%; max-width:440px; }
.sf-auth .sf-stack:has(> .acard.wide) { max-width:900px; }
.sf-back { display:block; margin:0 0 8px; padding:6px 2px; background:none; border:0; cursor:pointer;
  color:var(--gold-bright); font:500 17px "Oswald",sans-serif; letter-spacing:1px; text-shadow:0 1px 6px rgba(0,0,0,.9); }
.sf-back:hover { color:#fff; }
.sf-back:focus-visible { outline:2px solid #ffd36b; }
.sf-auth .acard { animation:sf-open .25s ease-out; }
@keyframes sf-open { from { opacity:0; transform:scale(.97); } }
@media (prefers-reduced-motion:reduce) { .sf-auth .acard, .sf-moonglow { animation:none; } }
a, button { touch-action:manipulation; }

/* ---------- TOASTS ---------- */
.sf-toasts { position:fixed; inset:calc(90px + env(safe-area-inset-top)) auto auto 50%; transform:translateX(-50%); z-index:1000; width:min(92vw,380px); display:grid; gap:8px; pointer-events:none;
  margin:0; padding:0; border:0; background:none; overflow:visible; font-family:"Oswald","Arial Narrow",sans-serif; }
.sf-toast { padding:12px 16px; text-align:center; font-size:15px; letter-spacing:.4px; border:1px solid; border-radius:10px; background:#140000; box-shadow:0 8px 24px rgba(0,0,0,.55); animation:sf-toast-in .25s ease-out; }
.sf-toast.success { color:#9be7a6; }
.sf-toast.error { color:#ff8a80; }
.sf-toast.info { color:#f3c77e; }
@keyframes sf-toast-in { from { opacity:0; transform:translateY(-8px); } }
@media (prefers-reduced-motion:reduce) { .sf-toast { animation:none; } }
`;
