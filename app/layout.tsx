"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    google?: any;
  }
}

/* ======================= CONFIG ======================= */
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://masterapi.springfest.in";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
const SESSION_KEY = "sf_session";

/* ======================= TYPES ======================= */
type User = {
  sfId: string; id: number; email: string; mobile: string; college: string; city: string; name: string;
  dob: string; yop: number; addr: string; state: string; gender: string; is_ca: number;
};
type Session = { token: string; user: User };
type View = "home" | "signin" | "signup" | "dashboard";
type Go = (v: View, flash?: string) => void;
type Errs = Record<string, string>;
type Idea = { id: number; title: string; idea: string; category: string; graded: number; createdAt: string };
type Complaint = { id: number; type: string; issue: string; status: string; created_at: string; remarks?: string };
type FieldEvt = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

/* ======================= API LAYER ======================= */
class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) { super(message); this.status = status; }
}

async function post(path: string, body: Record<string, unknown>): Promise<any> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/user/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.");
  }
  let data: any = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  const badCode = data && typeof data.code === "number" && data.code !== 0;
  if (!res.ok || badCode) {
    throw new ApiError((data && (data.message || data.error)) || "Something went wrong. Please try again.", res.status);
  }
  return data;
}

const api = {
  register: (b: Record<string, unknown>) => post("register_user", b),
  login: (email: string, password: string) => post("login", { email, password }),
  googleLogin: (token: string) => post("login/google", { token }),
  changePassword: (token: string, email: string, password: string) => post("changePassword", { token, email, password }),
  submitIdea: (token: string, title: string, idea: string, category: string) => post("ideas/submitIdeas", { token, title, idea, category }),
  fetchIdeas: (token: string) => post("ideas/fetchIdeas", { token }),
  submitComplaint: (token: string, type: string, issue: string) => post("complaints/submitComplaints", { token, type, issue }),
  fetchComplaints: (token: string) => post("complaints/fetchComplaints", { token }),
  cancelComplaint: (token: string, id: number) => post("complaints/cancelComplaints", { id, token }),
  requestOtp: (email: string, security_question: string, security_answer: string) =>
    post("forgotPassword/requestOtp", { email, security_question, security_answer }),
  requestOtpNoQA: (email: string) => post("forgotPassword/otpRemoveQA", { email }),
  verifyOtp: (email: string, otp: string, password: string) => post("forgotPassword/verifyOtp", { email, otp, password }),
};

const sessionFromLogin = (data: any): Session => {
  const token = data?.data?.token;
  const user = data?.data?.data;
  if (!token || !user) throw new ApiError("Unexpected response from server.");
  return { token, user };
};

/* ======================= CONSTANTS ======================= */
const links: [string, string, boolean?][] = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/schedule", "Schedule"],
  ["/gallery", "Gallery"],
  ["/aftermovie", "Aftermovie"],
  ["/accommodation", "Accommodation"],
  ["/merch", "Merch"],
  ["/faq", "FAQ"],
  ["/sponsors", "Sponsors", true],
  ["https://teams.springfest.in/", "Our Team", true],
];

const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
const SECURITY_QS = ["What was the name of your first pet?","What is your mother's maiden name?","What was the name of your primary school?","What is your favourite childhood nickname?","In which city were you born?"];
const GENDER_CODE: Record<string, string> = { Male: "M", Female: "F", Other: "O", "Prefer not to say": "O" };
const COMPLAINT_STATUSES = ["In Progress", "Resolved", "Closed"];
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const fmtDate = (s?: string) => (s ? new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");

/* ======================= ICONS ======================= */
const EyeIcon = ({ off }: { off: boolean }) =>
  off ? (
    <svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
  ) : (
    <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  );

/* ======================= TOP BAR ======================= */
function Topbar({ pathname, onHome, onAccount, loggedIn }: { pathname: string; onHome: () => void; onAccount: () => void; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!open) return;
      const t = e.target as Node;
      if (navRef.current && !navRef.current.contains(t) && btnRef.current && !btnRef.current.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <header className="topbar">
      <Link className="brand" href="/" onClick={onHome}><img src="/assets/LogoIIT.webp" alt="Festival and institute logos" /></Link>
      <button ref={btnRef} className="nav-toggle" type="button" aria-label="Menu" aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      <nav ref={navRef} className={"topnav" + (open ? " open" : "")} id="topnav" aria-label="Main navigation" onClick={() => setOpen(false)}>
        {links.map(([href, label, external]) => external ? (
          <a key={href} href={href} className="nav-link" target="_blank" rel="noreferrer">{label}</a>
        ) : (
          <Link key={href} href={href} className={"nav-link" + (pathname === href ? " active" : "")} onClick={href === "/" ? onHome : undefined}>{label}</Link>
        ))}
        {loggedIn && (
          <Link href="/" className="nav-link" onClick={onAccount}>Dashboard</Link>
        )}
      </nav>
    </header>
  );
}

/* ======================= SIGN IN BUTTON (SVG) ======================= */
function SignInButton({ onClick, label }: { onClick?: () => void; label: string }) {
  const [clicked, setClicked] = useState(false);
  const handle = () => {
    setClicked(false);
    requestAnimationFrame(() => {
      setClicked(true);
      setTimeout(() => setClicked(false), 700);
    });
    onClick && onClick();
  };
  const dots = (n: number) => Array.from({ length: n }).map((_, i) => <i key={i} />);
  return (
    <button className={"rb-btn" + (clicked ? " rb-clicked" : "")} type="button" aria-label={label} onClick={handle}>
      <svg className="rb-frame" viewBox="0 0 680 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="rbGold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="680" y2="170">
            <stop offset="0" stopColor="#8a5316" /><stop offset=".10" stopColor="#f8dc93" /><stop offset=".22" stopColor="#c98b36" />
            <stop offset=".34" stopColor="#fff2c2" /><stop offset=".46" stopColor="#b8761f" /><stop offset=".58" stopColor="#f6d58a" />
            <stop offset=".70" stopColor="#c58532" /><stop offset=".82" stopColor="#fff0b9" /><stop offset=".92" stopColor="#d09a45" />
            <stop offset="1" stopColor="#8a5316" />
          </linearGradient>
          <linearGradient id="rbGoldHot" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="340" y2="85" spreadMethod="repeat">
            <stop offset="0" stopColor="#ffb42a" /><stop offset=".3" stopColor="#ffe9a0" /><stop offset=".5" stopColor="#fffbe6" />
            <stop offset=".7" stopColor="#ffd25c" /><stop offset="1" stopColor="#ffb42a" />
            <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="340 85" dur="2.8s" repeatCount="indefinite" />
          </linearGradient>
          <radialGradient id="rbRed" cx="50%" cy="40%" r="75%">
            <stop offset="0" stopColor="#c8171c" /><stop offset=".7" stopColor="#a50f14" /><stop offset="1" stopColor="#6f0a0f" />
          </radialGradient>
          <radialGradient id="rbRedDark" cx="50%" cy="40%" r="75%">
            <stop offset="0" stopColor="#9a1218" /><stop offset=".7" stopColor="#7d0c11" /><stop offset="1" stopColor="#520709" />
          </radialGradient>
          <linearGradient id="rbGloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="rbBevel" x="-5%" y="-12%" width="110%" height="124%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="blur" />
            <feSpecularLighting in="blur" surfaceScale="4" specularConstant="0.95" specularExponent="24" lightingColor="#fff4cf" result="spec">
              <fePointLight x="140" y="-40" z="150" />
            </feSpecularLighting>
            <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
            <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.9" k4="0" />
          </filter>

          <g id="rbCorner">
            <path d="M70 66 C66 44 88 28 114 31 C132 33 136 52 120 55 C108 57 102 44 112 42" />
            <path d="M84 62 C84 52 94 46 102 50 C108 54 104 60 98 58" />
            <path d="M100 68 C100 58 110 54 116 60 C120 65 114 70 109 67" />
            <path d="M114 31 C134 20 156 36 182 27 C196 22 208 26 216 32 C222 36 230 34 234 30" />
            <path d="M70 66 C72 76 84 80 92 76 C98 72 94 66 88 68" />
            <path d="M70 66 C64 72 63 78 66 82" />
            <path d="M121 45 h.01" strokeWidth="4.8" />
            <path d="M84 56 h.01" strokeWidth="4.2" />
            <path d="M238 30 h.01" strokeWidth="3.6" />
          </g>
          <g id="rbCornerFill">
            <path d="M134 42 C140 32 156 32 164 42 C156 49 142 49 134 42 Z" />
            <path d="M168 33 C172 26 182 26 188 33 C182 39 174 39 168 33 Z" />
            <path d="M196 29 C199 24 207 24 211 29 C207 33 200 33 196 29 Z" />
            <path d="M94 76 C96 82 102 84 106 80 C104 76 98 74 94 76 Z" />
          </g>
          <g id="rbEdge">
            <path d="M350 26 C368 26 378 36 394 32 C408 28 408 18 398 19 C390 20 390 28 398 29" />
            <path d="M394 32 C410 36 424 30 436 26" />
            <path d="M372 36 C378 42 388 42 392 38" />
            <path d="M404 24 h.01" strokeWidth="3.6" />
          </g>
          <g id="rbEdgeFill">
            <path d="M414 32 C418 26 428 25 434 30 C428 36 419 36 414 32 Z" />
            <path d="M356 31 C358 26 366 26 370 30 C366 35 359 35 356 31 Z" />
          </g>
          <g id="rbTip">
            <path d="M84 70 C74 72 68 78 70 85" />
            <path d="M84 100 C74 98 68 92 70 85" />
          </g>
          <g id="rbJewel">
            <path d="M340 4 l12 10 l-12 10 l-12 -10 Z" />
            <path d="M340 9 l6 5 l-6 5 l-6 -5 Z" fill="#9c0d12" stroke="#5a2a05" strokeWidth=".8" />
          </g>
          <path id="rbSpark" d="M0 -7 Q0 0 7 0 Q0 0 0 7 Q0 0 -7 0 Q0 0 0 -7 Z" />
          <path id="rbOutline" d="M10 85 C40 75 52 60 55 30 L60 22 Q62 14 72 14 L608 14 Q618 14 620 22 L625 30 C628 60 640 75 670 85 C640 95 628 110 625 140 L620 148 Q618 156 608 156 L72 156 Q62 156 60 148 L55 140 C52 110 40 95 10 85 Z" />
        </defs>

        <use href="#rbOutline" className="rb-body" />
        <use href="#rbOutline" className="rb-gloss" transform="translate(340 85) scale(.93 .84) translate(-340 -85)" />

        <g className="rb-bevel">
          <use href="#rbOutline" className="rb-hair" strokeWidth="1.2" transform="translate(340 85) scale(1.014 1.045) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-edge" strokeWidth="11" />
          <use href="#rbOutline" className="rb-gold" strokeWidth="8" />
          <use href="#rbOutline" className="rb-shine" strokeWidth="1.3" transform="translate(340 85) scale(.992 .974) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-groove" strokeWidth=".9" transform="translate(340 85) scale(.998 .992) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-pearls" strokeWidth="3.4" transform="translate(340 85) scale(.958 .905) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-inshadow" strokeWidth="6" transform="translate(340 85) scale(.925 .83) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-edge" strokeWidth="4" transform="translate(340 85) scale(.93 .84) translate(-340 -85)" />
          <use href="#rbOutline" className="rb-gold" strokeWidth="2.4" transform="translate(340 85) scale(.93 .84) translate(-340 -85)" />

          <g className="rb-gold" strokeWidth="2.6">
            <use href="#rbCorner" />
            <use href="#rbCorner" transform="translate(680 0) scale(-1 1)" />
            <use href="#rbCorner" transform="translate(0 170) scale(1 -1)" />
            <use href="#rbCorner" transform="translate(680 170) scale(-1 -1)" />
            <g transform="translate(0 4)">
              <use href="#rbEdge" />
              <use href="#rbEdge" transform="translate(680 0) scale(-1 1)" />
            </g>
            <g transform="translate(0 166) scale(1 -1)">
              <use href="#rbEdge" />
              <use href="#rbEdge" transform="translate(680 0) scale(-1 1)" />
            </g>
            <use href="#rbTip" />
            <use href="#rbTip" transform="translate(680 0) scale(-1 1)" />
          </g>

          <g className="rb-gfill">
            <use href="#rbCornerFill" />
            <use href="#rbCornerFill" transform="translate(680 0) scale(-1 1)" />
            <use href="#rbCornerFill" transform="translate(0 170) scale(1 -1)" />
            <use href="#rbCornerFill" transform="translate(680 170) scale(-1 -1)" />
            <g transform="translate(0 4)">
              <use href="#rbEdgeFill" />
              <use href="#rbEdgeFill" transform="translate(680 0) scale(-1 1)" />
            </g>
            <g transform="translate(0 166) scale(1 -1)">
              <use href="#rbEdgeFill" />
              <use href="#rbEdgeFill" transform="translate(680 0) scale(-1 1)" />
            </g>
          </g>

          <g className="rb-gfill">
            <use href="#rbJewel" />
            <use href="#rbJewel" transform="translate(0 170) scale(1 -1)" />
            <use href="#rbJewel" transform="translate(46 85) scale(.55) translate(-340 -14)" />
            <use href="#rbJewel" transform="translate(634 85) scale(.55) translate(-340 -14)" />
          </g>
        </g>

        <g className="rb-spark">
          <use href="#rbSpark" transform="translate(150 15) scale(1.1)" />
          <use href="#rbSpark" transform="translate(530 155) scale(1.1)" />
          <use href="#rbSpark" transform="translate(618 40) scale(.8)" />
          <use href="#rbSpark" transform="translate(62 130) scale(.8)" />
        </g>
      </svg>

      <span className="rb-streak rb-top" />
      <span className="rb-streak rb-bot" />
      <span className="rb-label">{label}</span>
      <span className="rb-fx rb-float">{dots(12)}</span>
      <span className="rb-fx rb-burst">{dots(16)}</span>
    </button>
  );
}

/* ======================= HOME ======================= */
function Home({ onSignIn, loggedIn }: { onSignIn: () => void; loggedIn: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const upright = window.matchMedia("(max-width:1180px) and (orientation:portrait)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    const showLastFrame = () => {
      const seek = () => { try { v.pause(); v.currentTime = Math.max(0, v.duration - 0.05); } catch (e) {} };
      if (v.readyState >= 1) seek(); else v.addEventListener("loadedmetadata", seek, { once: true });
    };
    const update = () => {
      const src = upright.matches ? "/assets/background-mobile.mp4" : "/assets/background.mp4";
      if (v.getAttribute("src") === src) return;
      v.poster = upright.matches ? "/assets/poster-mobile.webp" : "/assets/poster.webp";
      v.muted = true; v.loop = false; v.preload = "auto"; v.src = src;
      if (calm.matches) { showLastFrame(); return; }
      const p = v.play();
      if (p && p.catch) p.catch(showLastFrame);
    };
    update();
    upright.addEventListener && upright.addEventListener("change", update);
    return () => { upright.removeEventListener && upright.removeEventListener("change", update); };
  }, []);

  return (
    <section className="main-panel" id="home">
      <video ref={videoRef} className="bg-video" muted playsInline preload="none" disablePictureInPicture aria-hidden="true" tabIndex={-1} />
      <div className="bg-shade" aria-hidden="true" />

      <div className="hero-mark">
        <img src="/assets/springfest-logo.webp" alt="Spring Fest — 68th Edition" />
      </div>
      <div className="divider" aria-hidden="true"><i /></div>

      <div className="bottom-area">
        <SignInButton label={loggedIn ? "Dashboard" : "Sign In"} onClick={() => setTimeout(onSignIn, 350)} />
        <div className="socials" aria-label="Social media links">
          <a href="#" aria-label="Facebook" title="Facebook"><svg viewBox="0 0 24 24"><path d="M13.7 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.5V13h2.8v8h3.4z" /></svg></a>
          <a href="#" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" className="stroke"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.7" cy="6.6" r=".9" className="fill" /></svg></a>
          <a href="#" aria-label="X" title="X" className="x-icon">𝕏</a>
          <a href="#" aria-label="YouTube" title="YouTube"><svg viewBox="0 0 24 24"><path d="M23 7.1a3 3 0 0 0-2.1-2.2C19 4.4 12 4.4 12 4.4s-7 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.2c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.2 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9zM9.7 15.7V8.3l6.2 3.7z" /></svg></a>
          <a href="#" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24"><path d="M4.2 3.2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM2.5 9h3.4v12H2.5zM8 9h3.2v1.6h.1A3.5 3.5 0 0 1 14.5 8c3.5 0 4.2 2.3 4.2 5.3V21h-3.4v-6.8c0-1.6 0-3.6-2.2-3.6s-2.5 1.7-2.5 3.5V21H8z" /></svg></a>
        </div>
      </div>
    </section>
  );
}

/* ======================= SHARED FORM PIECES ======================= */
function Field({ label, req, error, full, children }: { label?: string; req?: boolean; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={"field" + (full ? " full" : "") + (error ? " invalid" : "")}>
      {label && <label>{label} {req && <span className="req">*</span>}</label>}
      {children}
      <div className="msg">{error || ""}</div>
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: (e: FieldEvt) => void; placeholder?: string; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} />
      <button className="eye" type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((s) => !s)}>
        <EyeIcon off={show} />
      </button>
    </div>
  );
}

type CapApi = { refresh?: () => void; matches?: (v: string) => boolean };

function Captcha({ apiRef, value, onChange }: { apiRef: React.MutableRefObject<CapApi>; value: string; onChange: (e: FieldEvt) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const code = useRef("");

  const draw = () => {
    const el = cv.current;
    if (!el) return;
    const c = el.getContext("2d");
    if (!c) return;
    const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 5; i++) s += ch[Math.floor(Math.random() * ch.length)];
    code.current = s;
    const dpr = window.devicePixelRatio || 1, w = 150, h = 44;
    el.width = w * dpr; el.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#3a0000"); g.addColorStop(1, "#1a0000");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = "rgba(" + (200 + Math.random() * 55) + "," + (90 + Math.random() * 90) + ",60,.45)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(Math.random() * w, Math.random() * h);
      c.bezierCurveTo(Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h); c.stroke();
    }
    for (let i = 0; i < 28; i++) { c.fillStyle = "rgba(255,200,120,.35)"; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    c.textBaseline = "middle";
    for (let i = 0; i < s.length; i++) {
      c.save(); c.translate(14 + i * 27, h / 2 + (Math.random() * 6 - 3)); c.rotate((Math.random() - 0.5) * 0.6);
      c.font = "500 " + (24 + Math.random() * 4) + "px Oswald, sans-serif"; c.fillStyle = i % 2 ? "#ffe0a0" : "#f3c77e";
      c.shadowColor = "rgba(255,80,40,.7)"; c.shadowBlur = 4; c.fillText(s[i], 0, 0); c.restore();
    }
  };

  useEffect(() => {
    draw();
    apiRef.current = {
      refresh: draw,
      matches: (v) => v.trim().toUpperCase() === code.current,
    };
  }, []); // eslint-disable-line

  return (
    <div className="captcha">
      <canvas ref={cv} aria-label="Captcha image" />
      <button className="icon-btn" type="button" aria-label="New captcha" title="New captcha" onClick={draw}>
        <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" /></svg>
      </button>
      <input type="text" autoComplete="off" maxLength={5} placeholder="Type the characters" value={value} onChange={onChange} />
    </div>
  );
}

function AuthHeader({ title }: { title: string }) {
  return (
    <>
      <img className="alogo" src="/assets/springfest-logo.webp" alt="Spring Fest — 68th Edition" />
      <h1>{title}</h1>
      <div className="divider" aria-hidden="true"><i /></div>
    </>
  );
}

/* ---------- GOOGLE BUTTON (Google Identity Services) ---------- */
function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const init = () => {
      const g = window.google?.accounts?.id;
      if (!g || !box.current) return;
      g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r: any) => r?.credential && cb.current(r.credential) });
      box.current.innerHTML = "";
      g.renderButton(box.current, { theme: "filled_black", size: "large", text: "continue_with", shape: "rectangular", width: Math.min(400, box.current.offsetWidth || 320) });
    };
    if (window.google?.accounts?.id) { init(); return; }
    let s = document.getElementById("gsi-script") as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement("script");
      s.id = "gsi-script"; s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.defer = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", init);
    return () => s?.removeEventListener("load", init);
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return <button className="btn google" type="button" disabled title="Set NEXT_PUBLIC_GOOGLE_CLIENT_ID">Google sign-in not configured</button>;
  }
  return <div className="gbtn" ref={box} />;
}

/* ---------- FORGOT PASSWORD ---------- */
function ForgotPassword({ onBack, onDone, initialEmail }: { onBack: () => void; onDone: (msg: string) => void; initialEmail: string }) {
  const [mode, setMode] = useState<"qa" | "otp">("qa"); // qa = with security question, otp = email OTP only
  const [step, setStep] = useState<"request" | "verify">("request");
  const [f, setF] = useState({ email: initialEmail, sq: "", sa: "", otp: "", pw: "", confirm: "" });
  const [err, setErr] = useState<Errs>({});
  const [notice, setNotice] = useState("");
  const [fail, setFail] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: FieldEvt) => {
    const v = k === "otp" ? e.target.value.replace(/\D/g, "") : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = {};
    const email = f.email.trim();
    n.email = !email ? "Email is required" : !isEmail(email) ? "Enter a valid email" : "";
    if (mode === "qa") {
      n.sq = f.sq ? "" : "Select your security question";
      n.sa = f.sa.trim() ? "" : "Security answer is required";
    }
    setErr(n);
    if (Object.values(n).some(Boolean)) return;
    setBusy(true); setFail(""); setNotice("");
    try {
      const res = mode === "qa" ? await api.requestOtp(email, f.sq, f.sa.trim()) : await api.requestOtpNoQA(email);
      setNotice(res?.message || "OTP sent to your email.");
      setF((x) => ({ ...x, otp: "", pw: "", confirm: "" }));
      setStep("verify");
    } catch (ex: any) {
      setFail(ex.message);
    } finally { setBusy(false); }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = {};
    n.otp = !f.otp ? "Enter the OTP from your email" : "";
    n.pw = !f.pw ? "New password is required" : (f.pw.length < 8 || !/[A-Za-z]/.test(f.pw) || !/\d/.test(f.pw)) ? "At least 8 characters with letters and numbers" : "";
    n.confirm = !f.confirm ? "Confirm your password" : f.confirm !== f.pw ? "Passwords do not match" : "";
    setErr(n);
    if (Object.values(n).some(Boolean)) return;
    setBusy(true); setFail("");
    try {
      await api.verifyOtp(f.email.trim(), f.otp, f.pw);
      onDone("Password updated. Please sign in with your new password.");
    } catch (ex: any) {
      // A wrong OTP invalidates it: the user must request a fresh one.
      setStep("request");
      setNotice("");
      setFail((ex.message || "OTP verification failed.") + " Please request a new OTP.");
    } finally { setBusy(false); }
  };

  return (
    <section className="acard">
      <AuthHeader title="Forgot Password" />
      {step === "request" ? (
        <>
          <p className="note">
            {mode === "qa"
              ? "Enter your email and security answer and we'll send you an OTP."
              : "Enter your registered email and we'll send you an OTP."}
          </p>
          <form onSubmit={request} noValidate>
            <Field label="Email" req error={err.email}>
              <input type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} />
            </Field>
            {mode === "qa" && (
              <>
                <Field label="Security Question" req error={err.sq}>
                  <select value={f.sq} onChange={set("sq")}>
                    <option value="">Select a question</option>
                    {SECURITY_QS.map((v) => <option key={v}>{v}</option>)}
                  </select>
                </Field>
                <Field label="Security Answer" req error={err.sa}>
                  <input type="text" autoComplete="off" placeholder="Your answer" value={f.sa} onChange={set("sa")} />
                </Field>
              </>
            )}
            {fail && <div className="bad">{fail}</div>}
            <p className="hint">You can request up to 5 OTPs per hour.</p>
            <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send OTP"}</button>
          </form>
          <div className="foot">
            <a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); setMode(mode === "qa" ? "otp" : "qa"); setErr({}); setFail(""); }}>
              {mode === "qa" ? "Forgot your security question? Use email OTP only" : "Use my security question instead"}
            </a>
          </div>
        </>
      ) : (
        <>
          <p className="note">Enter the OTP sent to {f.email.trim()} and choose a new password.</p>
          <form onSubmit={verify} noValidate>
            {notice && <div className="ok">{notice}</div>}
            <Field label="OTP" req error={err.otp}>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="Enter OTP" value={f.otp} onChange={set("otp")} />
            </Field>
            <Field label="New Password" req error={err.pw}>
              <PasswordInput value={f.pw} autoComplete="new-password" placeholder="Min 8 chars, letters & numbers" onChange={set("pw")} />
            </Field>
            <Field label="Confirm Password" req error={err.confirm}>
              <PasswordInput value={f.confirm} autoComplete="new-password" placeholder="Re-enter password" onChange={set("confirm")} />
            </Field>
            {fail && <div className="bad">{fail}</div>}
            <button className="btn" type="submit" disabled={busy}>{busy ? "Updating…" : "Reset Password"}</button>
          </form>
          <div className="foot">
            <a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); setStep("request"); setFail(""); }}>Didn&apos;t get it? Request a new OTP</a>
          </div>
        </>
      )}
      <div className="foot"><a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); onBack(); }}>&larr; Back to Sign in</a></div>
    </section>
  );
}

/* ---------- SIGN IN ---------- */
function SignIn({ go, flash, onLogin }: { go: Go; flash: string; onLogin: (s: Session) => void }) {
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<Errs>({});
  const [fail, setFail] = useState("");
  const [msg, setMsg] = useState(flash);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = {};
    if (!email.trim()) n.email = "Email is required"; else if (!isEmail(email.trim())) n.email = "Enter a valid email";
    if (!pw) n.pw = "Password is required";
    setErr(n); setFail(""); setMsg("");
    if (Object.keys(n).length) return;
    setBusy(true);
    try {
      const res = await api.login(email.trim(), pw);
      onLogin(sessionFromLogin(res));
    } catch (ex: any) {
      setFail(ex.message);
    } finally { setBusy(false); }
  };

  const google = async (credential: string) => {
    setFail(""); setMsg(""); setBusy(true);
    try {
      const res = await api.googleLogin(credential);
      onLogin(sessionFromLogin(res));
    } catch (ex: any) {
      setFail(ex.message);
    } finally { setBusy(false); }
  };

  if (forgot)
    return (
      <ForgotPassword
        initialEmail={email}
        onBack={() => setForgot(false)}
        onDone={(m) => { setForgot(false); setMsg(m); setPw(""); }}
      />
    );

  return (
    <section className="acard">
      <AuthHeader title="Sign In" />
      <form onSubmit={submit} noValidate>
        {msg && <div className="ok">{msg}</div>}
        <Field label="Email" req error={err.email}>
          <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setErr((x) => ({ ...x, email: "" })); }} />
        </Field>
        <Field label="Password" req error={err.pw}>
          <PasswordInput value={pw} autoComplete="current-password" placeholder="Enter your password" onChange={(e) => { setPw(e.target.value); setErr((x) => ({ ...x, pw: "" })); }} />
        </Field>
        <div className="row"><a className="lnk" href="#" onClick={(e) => { e.preventDefault(); setForgot(true); }}>Forgot password?</a></div>
        {fail && <div className="bad">{fail}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait…" : "Sign In"}</button>
        <div className="or">OR</div>
        <GoogleButton onCredential={google} />
      </form>
      <div className="foot">New here? <a href="#" onClick={(e) => { e.preventDefault(); go("signup"); }}>Create new account</a></div>
    </section>
  );
}

/* ---------- SIGN UP ---------- */
const EMPTY = { name: "", email: "", password: "", confirm: "", gender: "", dob: "", mobile: "", year: "", college: "", addr: "", state: "", city: "", sq: "", sa: "", captcha: "" };

function SignUp({ go }: { go: Go }) {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<Errs>({});
  const [fail, setFail] = useState("");
  const [busy, setBusy] = useState(false);
  const capApi = useRef<CapApi>({});
  const set = (k: keyof typeof EMPTY) => (e: FieldEvt) => {
    let v = e.target.value;
    if (k === "mobile") v = v.replace(/\D/g, "");
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const y = new Date().getFullYear();
  const years: number[] = [];
  for (let i = y - 5; i <= y + 8; i++) years.push(i);

  let s = 0; const p = f.password;
  if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  const strColor = ["#e53a36", "#e53a36", "#f3a94d", "#d9c84a", "#6fd08c"][s];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = (k: keyof typeof EMPTY) => f[k].trim();
    const n: Errs = {};
    n.name = !t("name") ? "Full name is required" : t("name").length < 2 ? "Enter your full name" : "";
    n.email = !t("email") ? "Email is required" : !isEmail(t("email")) ? "Enter a valid email" : "";
    n.password = !p ? "Password is required" : (p.length < 8 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) ? "At least 8 characters with letters and numbers" : "";
    n.confirm = !f.confirm ? "Confirm your password" : f.confirm !== p ? "Passwords do not match" : "";
    n.gender = f.gender ? "" : "Select your gender";
    const age = f.dob ? (Date.now() - new Date(f.dob).getTime()) / 31557600000 : 0;
    n.dob = !f.dob ? "Date of birth is required" : age < 10 || age > 80 ? "Enter a valid date of birth" : "";
    n.mobile = !t("mobile") ? "Mobile number is required" : !/^[6-9]\d{9}$/.test(t("mobile")) ? "Enter a valid 10-digit mobile number" : "";
    n.year = f.year ? "" : "Select year of passing";
    n.college = t("college") ? "" : "College / University is required";
    n.addr = t("addr") ? "" : "Address is required";
    n.state = f.state ? "" : "Select your state";
    n.city = t("city") ? "" : "City is required";
    n.sq = f.sq ? "" : "Select a security question";
    n.sa = t("sa") ? "" : "Security answer is required";
    if (!t("captcha")) n.captcha = "Enter the captcha";
    else if (!capApi.current.matches?.(f.captcha)) {
      n.captcha = "Captcha does not match";
      setF((x) => ({ ...x, captcha: "" }));
      capApi.current.refresh?.();
    } else n.captcha = "";
    setErr(n); setFail("");
    if (Object.values(n).some(Boolean)) return;

    setBusy(true);
    try {
      await api.register({
        name: t("name"),
        password: p,
        gender: GENDER_CODE[f.gender] || "O",
        email: t("email"),
        dob: f.dob,
        mobile: t("mobile"),
        yop: Number(f.year),
        college: t("college"),
        addr: t("addr"),
        city: t("city"),
        state: f.state,
        security_question: f.sq,
        security_answer: t("sa"),
        captcha: t("captcha"),
      });
      go("signin", "Account created successfully. Please sign in.");
    } catch (ex: any) {
      setFail(ex.message);
      capApi.current.refresh?.();
      setF((x) => ({ ...x, captcha: "" }));
    } finally { setBusy(false); }
  };

  return (
    <section className="acard wide">
      <AuthHeader title="Create New Account" />
      <form onSubmit={submit} noValidate>
        <div className="grid">
          <Field label="Full Name" req full error={err.name}>
            <input type="text" autoComplete="name" placeholder="As on your college ID" value={f.name} onChange={set("name")} />
          </Field>
          <Field label="Email" req full error={err.email}>
            <input type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} />
          </Field>
          <Field label="Password" req error={err.password}>
            <PasswordInput value={f.password} autoComplete="new-password" placeholder="Min 8 chars, letters & numbers" onChange={set("password")} />
            <div className="strength"><i style={{ width: (p ? s * 25 : 0) + "%", background: strColor }} /></div>
          </Field>
          <Field label="Confirm Password" req error={err.confirm}>
            <PasswordInput value={f.confirm} autoComplete="new-password" placeholder="Re-enter password" onChange={set("confirm")} />
          </Field>
          <Field label="Gender" req error={err.gender}>
            <select value={f.gender} onChange={set("gender")}>
              <option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
            </select>
          </Field>
          <Field label="Date of Birth" req error={err.dob}>
            <input type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={f.dob} onChange={set("dob")} />
          </Field>
          <Field label="Mobile Number" req error={err.mobile}>
            <div className="mobile"><span className="cc">+91</span>
              <input type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" placeholder="10-digit number" value={f.mobile} onChange={set("mobile")} />
            </div>
          </Field>
          <Field label="Year of Passing" req error={err.year}>
            <select value={f.year} onChange={set("year")}>
              <option value="">Select year</option>
              {years.map((v) => <option key={v}>{v}</option>)}
            </select>
          </Field>
          <Field label="College / University" req full error={err.college}>
            <input type="text" autoComplete="organization" placeholder="e.g. IIT Kharagpur" value={f.college} onChange={set("college")} />
          </Field>
          <Field label="Address" req full error={err.addr}>
            <input type="text" autoComplete="street-address" placeholder="Your address" value={f.addr} onChange={set("addr")} />
          </Field>
          <Field label="State" req error={err.state}>
            <select value={f.state} onChange={set("state")}>
              <option value="">Select state</option>
              {STATES.map((v) => <option key={v}>{v}</option>)}
            </select>
          </Field>
          <Field label="City" req error={err.city}>
            <input type="text" autoComplete="address-level2" placeholder="Your city" value={f.city} onChange={set("city")} />
          </Field>
          <Field label="Security Question" req error={err.sq}>
            <select value={f.sq} onChange={set("sq")}>
              <option value="">Select a question</option>
              {SECURITY_QS.map((v) => <option key={v}>{v}</option>)}
            </select>
          </Field>
          <Field label="Security Answer" req error={err.sa}>
            <input type="text" autoComplete="off" placeholder="Your answer" value={f.sa} onChange={set("sa")} />
          </Field>
          <Field label="Captcha" req full error={err.captcha}>
            <Captcha apiRef={capApi} value={f.captcha} onChange={set("captcha")} />
          </Field>
        </div>
        {fail && <div className="bad">{fail}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Creating account…" : "Sign Up"}</button>
      </form>
      <div className="foot">Already registered? <a href="#" onClick={(e) => { e.preventDefault(); go("signin"); }}>Sign in</a></div>
    </section>
  );
}

/* ======================= DASHBOARD ======================= */
type Tab = "profile" | "ideas" | "complaints" | "password";
type PanelProps = { session: Session; onAuthFail: () => void };

const isAuthFailure = (e: any) => e instanceof ApiError && (e.status === 401 || e.status === 403);

function Profile({ user }: { user: User }) {
  const rows: [string, string][] = [
    ["SF ID", user.sfId], ["Name", user.name], ["Email", user.email], ["Mobile", user.mobile],
    ["College", user.college], ["Year of Passing", String(user.yop)], ["City", user.city], ["State", user.state],
    ["Address", user.addr], ["Gender", user.gender], ["Date of Birth", user.dob ? user.dob.slice(0, 10) : ""],
    ["Campus Ambassador", user.is_ca ? "Yes" : "No"],
  ];
  return (
    <dl className="profile">
      {rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v || "—"}</dd></div>
      ))}
    </dl>
  );
}

function Ideas({ session, onAuthFail }: PanelProps) {
  const [list, setList] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ title: "", category: "", idea: "" });
  const [err, setErr] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [ok, setOk] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.fetchIdeas(session.token);
      setList(Array.isArray(res?.data) ? res.data : []);
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setLoading(false); }
  }, [session.token]); // eslint-disable-line

  useEffect(() => { load(); }, [load]);

  const set = (k: keyof typeof f) => (e: FieldEvt) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = {
      title: f.title.trim() ? "" : "Title is required",
      category: f.category.trim() ? "" : "Category is required",
      idea: f.idea.trim() ? "" : "Describe your idea",
    };
    setErr(n); setFail(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    try {
      await api.submitIdea(session.token, f.title.trim(), f.idea.trim(), f.category.trim());
      setF({ title: "", category: "", idea: "" });
      setOk("Idea submitted successfully.");
      await load();
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setBusy(false); }
  };

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <div className="grid">
          <Field label="Title" req error={err.title}>
            <input type="text" placeholder="Idea title" value={f.title} onChange={set("title")} />
          </Field>
          <Field label="Category" req error={err.category}>
            <input type="text" placeholder="e.g. Technology" value={f.category} onChange={set("category")} />
          </Field>
          <Field label="Your Idea" req full error={err.idea}>
            <textarea placeholder="Describe your idea" value={f.idea} onChange={set("idea")} />
          </Field>
        </div>
        {ok && <div className="ok">{ok}</div>}
        {fail && <div className="bad">{fail}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit Idea"}</button>
      </form>

      <h2 className="sub">My Ideas</h2>
      {loading ? <p className="note">Loading…</p> : list.length === 0 ? <p className="note">You haven&apos;t submitted any ideas yet.</p> : (
        <ul className="items">
          {list.map((i) => (
            <li key={i.id} className="item">
              <div className="item-head">
                <strong>{i.title}</strong>
                <span className={"badge " + (i.graded ? "good" : "wait")}>{i.graded ? "Graded" : "Pending"}</span>
              </div>
              <p>{i.idea}</p>
              <small>{i.category} · {fmtDate(i.createdAt)}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ComplaintGroup({ status, items, cancellingId, onCancel }: { status: string; items: Complaint[]; cancellingId: number | null; onCancel: (id: number) => void }) {
  const cls = status === "Resolved" ? "good" : status === "Closed" ? "closed" : "wait";
  return (
    <section className="cgroup">
      <h3><span className={"badge " + cls}>{status}</span> <em>{items.length}</em></h3>
      {items.length === 0 ? <p className="note small">Nothing here.</p> : (
        <ul className="items">
          {items.map((c) => (
            <li key={c.id} className="item">
              <div className="item-head">
                <strong>{c.type}</strong>
                {status === "In Progress" && (
                  <button className="btn small" type="button" disabled={cancellingId === c.id} onClick={() => onCancel(c.id)}>
                    {cancellingId === c.id ? "Cancelling…" : "Cancel"}
                  </button>
                )}
              </div>
              <p>{c.issue}</p>
              {c.remarks && <p className="remark">Remarks: {c.remarks}</p>}
              <small>{fmtDate(c.created_at)}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Complaints({ session, onAuthFail }: PanelProps) {
  const [list, setList] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ type: "", issue: "" });
  const [err, setErr] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [fail, setFail] = useState("");
  const [ok, setOk] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.fetchComplaints(session.token);
      setList(Array.isArray(res?.data) ? res.data : []);
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setLoading(false); }
  }, [session.token]); // eslint-disable-line

  useEffect(() => { load(); }, [load]);

  const set = (k: keyof typeof f) => (e: FieldEvt) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = { type: f.type.trim() ? "" : "Complaint type is required", issue: f.issue.trim() ? "" : "Describe the issue" };
    setErr(n); setFail(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    try {
      await api.submitComplaint(session.token, f.type.trim(), f.issue.trim());
      setF({ type: "", issue: "" });
      setOk("Complaint submitted.");
      await load();
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setBusy(false); }
  };

  const cancel = async (id: number) => {
    if (!window.confirm("Cancel this complaint?")) return;
    setCancelling(id); setFail(""); setOk("");
    try {
      await api.cancelComplaint(session.token, id);
      await load();
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setCancelling(null); }
  };

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <div className="grid">
          <Field label="Type" req full error={err.type}>
            <input type="text" placeholder="What is this about?" value={f.type} onChange={set("type")} />
          </Field>
          <Field label="Issue" req full error={err.issue}>
            <textarea placeholder="Describe your issue" value={f.issue} onChange={set("issue")} />
          </Field>
        </div>
        {ok && <div className="ok">{ok}</div>}
        {fail && <div className="bad">{fail}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit Complaint"}</button>
      </form>

      <h2 className="sub">My Complaints</h2>
      {loading ? <p className="note">Loading…</p> : COMPLAINT_STATUSES.map((s) => (
        <ComplaintGroup key={s} status={s} items={list.filter((c) => c.status === s)} cancellingId={cancelling} onCancel={cancel} />
      ))}
    </div>
  );
}

function ChangePassword({ session, onAuthFail }: PanelProps) {
  const [f, setF] = useState({ pw: "", confirm: "" });
  const [err, setErr] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [ok, setOk] = useState("");
  const set = (k: keyof typeof f) => (e: FieldEvt) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n: Errs = {
      pw: !f.pw ? "New password is required" : (f.pw.length < 8 || !/[A-Za-z]/.test(f.pw) || !/\d/.test(f.pw)) ? "At least 8 characters with letters and numbers" : "",
      confirm: !f.confirm ? "Confirm your password" : f.confirm !== f.pw ? "Passwords do not match" : "",
    };
    setErr(n); setFail(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    try {
      const res = await api.changePassword(session.token, session.user.email, f.pw);
      setOk(res?.message || "Password updated successfully.");
      setF({ pw: "", confirm: "" });
    } catch (ex: any) {
      if (isAuthFailure(ex)) onAuthFail(); else setFail(ex.message);
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field label="New Password" req error={err.pw}>
        <PasswordInput value={f.pw} autoComplete="new-password" placeholder="Min 8 chars, letters & numbers" onChange={set("pw")} />
      </Field>
      <Field label="Confirm Password" req error={err.confirm}>
        <PasswordInput value={f.confirm} autoComplete="new-password" placeholder="Re-enter password" onChange={set("confirm")} />
      </Field>
      {ok && <div className="ok">{ok}</div>}
      {fail && <div className="bad">{fail}</div>}
      <button className="btn" type="submit" disabled={busy}>{busy ? "Updating…" : "Change Password"}</button>
    </form>
  );
}

function Dashboard({ session, onLogout }: { session: Session; onLogout: (expired?: boolean) => void }) {
  const [tab, setTab] = useState<Tab>("profile");
  const tabs: [Tab, string][] = [["profile", "Profile"], ["ideas", "Ideas"], ["complaints", "Complaints"], ["password", "Password"]];
  const expire = () => onLogout(true);

  return (
    <section className="acard dash">
      <AuthHeader title={"Welcome, " + (session.user.name || "Guest")} />
      <div className="tabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
        <button type="button" className="tab out" onClick={() => onLogout()}>Sign Out</button>
      </div>
      {tab === "profile" && <Profile user={session.user} />}
      {tab === "ideas" && <Ideas session={session} onAuthFail={expire} />}
      {tab === "complaints" && <Complaints session={session} onAuthFail={expire} />}
      {tab === "password" && <ChangePassword session={session} onAuthFail={expire} />}
    </section>
  );
}

/* ======================= ROOT LAYOUT ======================= */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [view, setView] = useState<View>("home");
  const [flash, setFlash] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const isHome = pathname === "/";

  // restore session
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s?.token && s?.user) setSession(s);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const go: Go = (v, msg = "") => { setFlash(msg); setView(v); };

  const login = (s: Session) => {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* ignore */ }
    setSession(s);
    go("dashboard");
  };

  const logout = (expired?: boolean) => {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setSession(null);
    go("signin", expired ? "Your session has expired. Please sign in again." : "");
  };

  const openAccount = () => go(session ? "dashboard" : "signin");

  const mode = !isHome ? "page" : view === "home" ? "home" : "auth";
  const authView: View = view === "dashboard" && !session ? "signin" : view;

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
        <div className={"sf-shell sf-" + mode}>
          <Topbar pathname={pathname} onHome={() => go("home")} onAccount={openAccount} loggedIn={!!session} />
          {mode === "home" && (
            <div className="sf-home"><div className="frame"><Home loggedIn={!!session} onSignIn={openAccount} /></div></div>
          )}
          {mode === "auth" && (
            <div className="sf-auth">
              <div className="shade" aria-hidden="true" />
              <main className="wrap">
                {authView === "signup" ? <SignUp go={go} />
                  : authView === "dashboard" && session ? <Dashboard session={session} onLogout={logout} />
                  : <SignIn key={flash} go={go} flash={flash} onLogin={login} />}
              </main>
            </div>
          )}
          {mode === "page" && <main className="sf-content">{children}</main>}
        </div>
      </body>
    </html>
  );
}

/* ======================= STYLES ======================= */
const CSS = `
* { box-sizing: border-box; }
html, body { width:100%; min-height:100%; margin:0; }
body { min-height:100vh; background:#1a0000; color:#f3c77e; font-family:"Oswald","Arial Narrow",sans-serif; }
body:has(.sf-home) { overflow:hidden; }

.sf-shell {
  --gold:#f3c77e; --gold-bright:#ffe0a0; --red:#b51b1c; --red-hot:#e53a36;
  --line:rgba(224,119,91,.42); --glass:rgba(14,0,0,.62); --field:rgba(10,0,0,.55); --err:#ff8a80;
  position:relative; min-height:100vh; color:var(--gold);
}
.sf-auth { position:relative; }
.sf-shell.sf-auth { background:#1a0000 url("/assets/bg-static.webp") center/cover fixed no-repeat; }
.sf-content { padding:100px 24px 48px; }

/* ---------- TOP BAR ---------- */
.sf-shell .topbar {
  position:absolute; top:0; left:0; right:0; z-index:5;
  display:flex; align-items:center; justify-content:space-between; gap:24px; padding:14px 34px;
  background:linear-gradient(to bottom, rgba(12,0,0,.78), rgba(12,0,0,0));
}
.sf-shell .brand { display:block; width:112px; flex:none; }
.sf-shell .brand img { display:block; width:100%; height:auto; }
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
  background:#1a0000; isolation:isolate; box-shadow:inset 0 0 0 1px rgba(255,180,130,.07), 0 0 18px rgba(0,0,0,.16);
}
.sf-home .main-panel { --temple-x:50%; --tower:45; position:absolute; inset:0; z-index:1; }
.sf-home .bg-video { position:fixed; top:0; left:0; width:100vw; height:100vh; object-fit:cover; z-index:-1; }
@media (min-width:1181px), (orientation:landscape) {
  .sf-home .bg-video {
    transform-origin: calc(var(--tower) * 1%) 50%;
    transform: translateX(calc((50 - var(--tower)) * 1vw)) scale(1.12);
  }
}
.sf-home .bg-shade { position:absolute; inset:0; z-index:0; pointer-events:none;
  background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,0,0,.45) 100%), linear-gradient(to top, rgba(20,0,0,.35) 0%, rgba(20,0,0,0) 30%); }
.sf-home .hero-mark { position:absolute; left:var(--temple-x); top:38%; transform:translate(-50%,-50%); width:min(35vw,500px); min-width:330px; z-index:2; }
.sf-home .hero-mark img { display:block; width:100%; height:auto; filter:drop-shadow(0 0 5px rgba(245,133,45,.16)); }
.sf-home .divider { position:absolute; left:var(--temple-x); top:calc(37% + min(11.5vw,125px) + 6px); transform:translateX(-50%);
  width:min(36vw,380px); display:flex; align-items:center; gap:10px; z-index:2; }
.sf-home .divider::before, .sf-home .divider::after { content:""; flex:1; height:1px; background:linear-gradient(90deg, transparent, var(--gold)); }
.sf-home .divider::after { background:linear-gradient(270deg, transparent, var(--gold)); }
.sf-home .divider i { width:7px; height:7px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.7); }
.sf-home .bottom-area { position:absolute; left:var(--temple-x); bottom:25px; transform:translateX(-50%); z-index:2; display:flex; flex-direction:column; align-items:center; gap:22px; }

/* ---------- SIGN IN BUTTON ---------- */
.rb-btn { all:unset; box-sizing:border-box; position:relative; display:block; width:min(220px,70vw); height:auto; aspect-ratio:680/170;
  container-type:inline-size; isolation:isolate; cursor:pointer; -webkit-tap-highlight-color:transparent; transition:transform .15s ease; }
.rb-btn:focus-visible { outline:2px solid #ffd36b; outline-offset:6px; }
.rb-btn .rb-frame { position:absolute; inset:0; width:100%; height:100%; display:block; overflow:visible; pointer-events:none;
  filter:drop-shadow(0 3px 4px rgba(0,0,0,.55)) drop-shadow(0 0 8px rgba(255,170,50,.25)); transition:filter .3s ease; }
.rb-btn .rb-body { fill:url(#rbRed); }
.rb-btn .rb-gloss { fill:url(#rbGloss); }
.rb-btn .rb-bevel { filter:url(#rbBevel); }
.rb-btn .rb-edge { fill:none; stroke:#3a1200; stroke-linejoin:round; opacity:.6; }
.rb-btn .rb-inshadow { fill:none; stroke:#3d0408; stroke-linejoin:round; opacity:.45; }
.rb-btn .rb-gold { fill:none; stroke:url(#rbGold); stroke-linecap:round; stroke-linejoin:round; transition:stroke .3s; }
.rb-btn .rb-gfill { fill:url(#rbGold); stroke:#5a2a05; stroke-width:.9; stroke-linejoin:round; }
.rb-btn .rb-shine { fill:none; stroke:#fff7d6; opacity:.8; stroke-linejoin:round; }
.rb-btn .rb-groove { fill:none; stroke:#5b2e08; opacity:.7; stroke-linejoin:round; }
.rb-btn .rb-hair { fill:none; stroke:#f3cf80; opacity:.9; stroke-linejoin:round; }
.rb-btn .rb-pearls { fill:none; stroke:url(#rbGold); stroke-linecap:round; stroke-dasharray:.1 6.4; }
.rb-btn .rb-spark { fill:#fff6d2; filter:drop-shadow(0 0 3px #ffd36b); }
.rb-btn .rb-streak { position:absolute; left:22%; width:56%; height:3px; border-radius:50%;
  background:radial-gradient(ellipse at center, #fff3c4 0%, #ffb631 45%, transparent 75%); filter:blur(1.5px); opacity:.55; pointer-events:none; transition:opacity .3s, filter .3s; }
.rb-btn .rb-top { top:6.5%; } .rb-btn .rb-bot { bottom:6.5%; }
.rb-btn .rb-label { position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  font-family:'Oswald','Impact',sans-serif; font-weight:600; text-transform:uppercase; font-size:clamp(22px,7vw,46px); font-size:11.5cqw;
  letter-spacing:.07em; line-height:1; pointer-events:none; background:linear-gradient(180deg,#ffe2a6 0%,#e9b46a 50%,#c98d45 100%);
  -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 2px 2px rgba(60,0,0,.7)); transition:filter .3s; }
.rb-btn .rb-fx { position:absolute; inset:0; pointer-events:none; overflow:visible; }
.rb-btn .rb-fx i { position:absolute; width:4px; height:4px; border-radius:50%; background:#ffc247; box-shadow:0 0 6px 2px rgba(255,160,40,.9); opacity:0; }
.rb-btn:hover .rb-gold { stroke:url(#rbGoldHot); }
.rb-btn:hover .rb-gfill { fill:url(#rbGoldHot); }
.rb-btn:hover .rb-pearls { stroke:url(#rbGoldHot); }
.rb-btn:hover .rb-frame { filter:drop-shadow(0 0 3px #ffd36b) drop-shadow(0 0 12px rgba(255,140,20,.9)) drop-shadow(0 0 28px rgba(255,90,0,.5)); }
.rb-btn:hover .rb-streak { opacity:1; filter:blur(1px) brightness(1.3); }
.rb-btn:hover .rb-label { filter:drop-shadow(0 0 6px rgba(255,190,80,.95)) drop-shadow(0 0 16px rgba(255,140,30,.8)); }
.rb-btn:hover .rb-float i { animation:rb-rise 2.4s linear infinite; }
@keyframes rb-rise { 0%{opacity:0;transform:translate(0,0) scale(.6);} 20%{opacity:1;} 100%{opacity:0;transform:translate(var(--dx,0),-70px) scale(1);} }
.rb-btn:active, .rb-btn.rb-clicked { transform:scale(.975); }
.rb-btn:active .rb-frame, .rb-btn.rb-clicked .rb-frame { filter:drop-shadow(0 1px 2px rgba(0,0,0,.6)); }
.rb-btn:active .rb-gold, .rb-btn.rb-clicked .rb-gold { stroke:url(#rbGold); }
.rb-btn:active .rb-gfill, .rb-btn.rb-clicked .rb-gfill { fill:url(#rbGold); }
.rb-btn:active .rb-pearls, .rb-btn.rb-clicked .rb-pearls { stroke:url(#rbGold); }
.rb-btn:active .rb-body, .rb-btn.rb-clicked .rb-body { fill:url(#rbRedDark); }
.rb-btn:active .rb-streak, .rb-btn.rb-clicked .rb-streak { opacity:0; }
.rb-btn:active .rb-label, .rb-btn.rb-clicked .rb-label { background:linear-gradient(180deg,#b98a52 0%,#8f6232 60%,#6e4521 100%);
  -webkit-background-clip:text; background-clip:text; filter:drop-shadow(0 2px 2px rgba(40,0,0,.8)); }
.rb-btn:active .rb-burst i, .rb-btn.rb-clicked .rb-burst i { animation:rb-burst .2s ease-out forwards; }
@keyframes rb-burst { 0%{opacity:1;transform:translate(0,0) scale(1.2);} 100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.2);} }
.rb-float i:nth-child(1){left:18%;top:20%;--dx:-6px;animation-delay:0s;}
.rb-float i:nth-child(2){left:27%;top:14%;--dx:8px;animation-delay:.5s;}
.rb-float i:nth-child(3){left:36%;top:10%;--dx:-10px;animation-delay:1.1s;}
.rb-float i:nth-child(4){left:46%;top:16%;--dx:6px;animation-delay:.3s;}
.rb-float i:nth-child(5){left:55%;top:8%;--dx:12px;animation-delay:1.5s;}
.rb-float i:nth-child(6){left:64%;top:18%;--dx:-8px;animation-delay:.8s;}
.rb-float i:nth-child(7){left:73%;top:12%;--dx:10px;animation-delay:1.9s;}
.rb-float i:nth-child(8){left:82%;top:22%;--dx:-5px;animation-delay:.2s;}
.rb-float i:nth-child(9){left:30%;top:80%;--dx:7px;animation-delay:1.3s;width:3px;height:3px;}
.rb-float i:nth-child(10){left:50%;top:86%;--dx:-9px;animation-delay:.7s;width:3px;height:3px;}
.rb-float i:nth-child(11){left:70%;top:82%;--dx:6px;animation-delay:1.7s;width:3px;height:3px;}
.rb-float i:nth-child(12){left:90%;top:40%;--dx:10px;animation-delay:1s;width:3px;height:3px;}
.rb-burst i { width:3px; height:3px; }
.rb-burst i:nth-child(1){left:6%;top:50%;--dx:-34px;--dy:-18px;}
.rb-burst i:nth-child(2){left:7%;top:42%;--dx:-46px;--dy:-4px;}
.rb-burst i:nth-child(3){left:6%;top:60%;--dx:-38px;--dy:22px;}
.rb-burst i:nth-child(4){left:10%;top:28%;--dx:-24px;--dy:-34px;}
.rb-burst i:nth-child(5){left:10%;top:74%;--dx:-26px;--dy:36px;}
.rb-burst i:nth-child(6){left:94%;top:50%;--dx:34px;--dy:-18px;}
.rb-burst i:nth-child(7){left:93%;top:42%;--dx:46px;--dy:-4px;}
.rb-burst i:nth-child(8){left:94%;top:60%;--dx:38px;--dy:22px;}
.rb-burst i:nth-child(9){left:90%;top:28%;--dx:24px;--dy:-34px;}
.rb-burst i:nth-child(10){left:90%;top:74%;--dx:26px;--dy:36px;}
.rb-burst i:nth-child(11){left:30%;top:8%;--dx:-10px;--dy:-30px;}
.rb-burst i:nth-child(12){left:50%;top:6%;--dx:4px;--dy:-34px;}
.rb-burst i:nth-child(13){left:70%;top:8%;--dx:12px;--dy:-30px;}
.rb-burst i:nth-child(14){left:35%;top:93%;--dx:-8px;--dy:32px;}
.rb-burst i:nth-child(15){left:55%;top:94%;--dx:6px;--dy:34px;}
.rb-burst i:nth-child(16){left:72%;top:93%;--dx:12px;--dy:30px;}

/* ---------- SOCIALS ---------- */
.sf-home .socials { display:flex; align-items:center; justify-content:center; gap:22px; }
.sf-home .socials a { color:var(--gold); width:29px; height:29px; display:grid; place-items:center; text-decoration:none; }
.sf-home .socials svg { width:29px; height:29px; fill:currentColor; }
.sf-home .socials svg.stroke { fill:none; stroke:currentColor; stroke-width:1.8; }
.sf-home .socials svg .fill { fill:currentColor; stroke:none; }
.sf-home .socials .x-icon { font-family:Arial,sans-serif; font-size:31px; font-weight:300; }

/* ---------- AUTH (sign in / sign up / dashboard) ---------- */
.sf-auth .shade { position:fixed; inset:0; z-index:0; pointer-events:none; background:radial-gradient(ellipse at 50% 45%, rgba(20,0,0,.35) 0%, rgba(20,0,0,.72) 100%); }
.sf-auth .wrap { position:relative; z-index:1; display:flex; justify-content:center; padding:96px 16px 48px; }
.sf-auth .acard { width:100%; max-width:440px; padding:30px 30px 26px; background:var(--glass); border:1px solid var(--line); border-radius:16px;
  backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); box-shadow:0 10px 40px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,180,130,.06); }
.sf-auth .acard.wide { max-width:760px; }
.sf-auth .acard.dash { max-width:900px; }
.sf-auth .alogo { display:block; width:190px; max-width:60%; margin:0 auto 6px; filter:drop-shadow(0 0 5px rgba(245,133,45,.2)); }
.sf-auth h1 { margin:0; text-align:center; font-weight:500; font-size:26px; letter-spacing:2.2px; text-transform:uppercase; color:var(--gold-bright); }
.sf-auth .divider { display:flex; align-items:center; gap:10px; margin:12px auto 20px; width:70%; }
.sf-auth .divider::before, .sf-auth .divider::after { content:""; flex:1; height:1px; background:linear-gradient(90deg, transparent, var(--gold)); }
.sf-auth .divider::after { background:linear-gradient(270deg, transparent, var(--gold)); }
.sf-auth .divider i { width:7px; height:7px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.7); }
.sf-auth form { display:grid; gap:16px; }
.sf-auth .grid { display:grid; grid-template-columns:1fr 1fr; gap:16px 18px; }
.sf-auth .full { grid-column:1/-1; }
.sf-auth .field label { display:block; margin-bottom:6px; font-size:13px; letter-spacing:1.4px; text-transform:uppercase; color:var(--gold-bright); opacity:.92; }
.sf-auth .field label .req { color:var(--red-hot); }
.sf-auth .field input, .sf-auth .field select { width:100%; height:44px; padding:0 14px; color:var(--gold-bright); font:400 16px "Oswald",sans-serif; letter-spacing:.4px;
  background:var(--field); border:1px solid var(--line); border-radius:10px; outline:none; transition:border-color .2s, box-shadow .2s; color-scheme:dark; }
.sf-auth .field textarea { width:100%; min-height:96px; padding:10px 14px; resize:vertical; color:var(--gold-bright); font:400 16px "Oswald",sans-serif; letter-spacing:.4px;
  background:var(--field); border:1px solid var(--line); border-radius:10px; outline:none; transition:border-color .2s, box-shadow .2s; color-scheme:dark; }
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
.sf-auth .captcha { display:flex; gap:10px; align-items:center; }
.sf-auth .captcha canvas { flex:none; height:44px; width:150px; border-radius:10px; border:1px solid var(--line); background:#1a0000; }
.sf-auth .captcha input { flex:1; min-width:0; }
.sf-auth .icon-btn { flex:none; width:44px; height:44px; display:grid; place-items:center; color:var(--gold); background:var(--field); border:1px solid var(--line); border-radius:10px; cursor:pointer; transition:.2s; }
.sf-auth .icon-btn:hover { border-color:var(--red-hot); color:var(--gold-bright); }
.sf-auth .icon-btn svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
.sf-auth .btn { height:48px; width:100%; cursor:pointer; text-transform:uppercase; letter-spacing:2.4px; font:500 17px "Oswald",sans-serif; color:#ffe9b8;
  background:radial-gradient(ellipse at 50% 35%, #c8171c, #8a0d12 75%); border:1px solid #f3c77e; border-radius:10px;
  box-shadow:0 0 0 3px rgba(243,199,126,.12), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.2); transition:.2s; }
.sf-auth .btn:hover:not(:disabled) { box-shadow:0 0 16px rgba(255,60,40,.6), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.25); transform:translateY(-1px); color:#fff; }
.sf-auth .btn:disabled { opacity:.6; cursor:not-allowed; }
.sf-auth .btn.small { height:34px; width:auto; padding:0 16px; font-size:13px; letter-spacing:1.4px; }
.sf-auth .btn.google { display:flex; align-items:center; justify-content:center; gap:12px; background:var(--field); letter-spacing:1.2px; font-size:15px; border-color:var(--line); box-shadow:none; color:var(--gold-bright); }
.sf-auth .btn.google:hover { border-color:var(--red-hot); box-shadow:0 0 12px rgba(255,40,35,.4); }
.sf-auth .btn.google svg { width:20px; height:20px; flex:none; }
.sf-auth .gbtn { display:flex; justify-content:center; min-height:44px; color-scheme:normal; }
.sf-auth .or { display:flex; align-items:center; gap:12px; font-size:13px; letter-spacing:2px; color:rgba(243,199,126,.7); }
.sf-auth .or::before, .sf-auth .or::after { content:""; flex:1; height:1px; background:var(--line); }
.sf-auth .row { display:flex; justify-content:flex-end; margin-top:-6px; }
.sf-auth a.lnk { color:var(--gold); text-decoration:none; letter-spacing:.6px; font-size:14px; border-bottom:1px solid transparent; transition:.2s; }
.sf-auth a.lnk:hover { color:#fff; border-bottom-color:var(--red-hot); text-shadow:0 0 10px rgba(255,120,60,.6); }
.sf-auth .foot { text-align:center; margin-top:18px; font-size:15px; letter-spacing:.6px; color:rgba(243,199,126,.85); }
.sf-auth .foot a { color:var(--gold-bright); font-weight:500; margin-left:4px; text-decoration:none; border-bottom:1px solid var(--red-hot); }
.sf-auth .foot a:hover { color:#fff; }
.sf-auth .note { text-align:center; font-size:14px; letter-spacing:.5px; color:var(--gold); margin:-6px 0 14px; }
.sf-auth .note.small { font-size:13px; margin:4px 0 10px; opacity:.8; }
.sf-auth .hint { margin:-6px 0 0; text-align:center; font-size:12.5px; letter-spacing:.4px; color:rgba(243,199,126,.7); }
.sf-auth .ok { text-align:center; color:#9be7a6; font-size:14px; letter-spacing:.5px; }
.sf-auth .bad { text-align:center; color:var(--err); font-size:14px; letter-spacing:.5px; padding:8px 12px; border:1px solid rgba(255,138,128,.4); border-radius:10px; background:rgba(120,0,0,.25); }

/* ---------- DASHBOARD ---------- */
.sf-auth .tabs { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin:0 0 20px; }
.sf-auth .tab { height:38px; padding:0 18px; cursor:pointer; text-transform:uppercase; letter-spacing:1.6px; font:500 14px "Oswald",sans-serif; color:var(--gold);
  background:var(--field); border:1px solid var(--line); border-radius:999px; transition:.2s; }
.sf-auth .tab:hover { border-color:var(--red-hot); color:var(--gold-bright); }
.sf-auth .tab.on { color:#3a0000; border-color:var(--gold-bright); background:linear-gradient(160deg,#ffe7ae,#e3a94f 60%,#b9772a); }
.sf-auth .tab.out { margin-left:auto; border-color:rgba(255,138,128,.5); }
.sf-auth .profile { display:grid; grid-template-columns:1fr 1fr; gap:12px 18px; margin:0; }
.sf-auth .profile div { padding:10px 14px; border:1px solid var(--line); border-radius:10px; background:var(--field); min-width:0; }
.sf-auth .profile dt { font-size:12px; letter-spacing:1.4px; text-transform:uppercase; opacity:.75; }
.sf-auth .profile dd { margin:4px 0 0; font-size:16px; color:var(--gold-bright); overflow-wrap:anywhere; }
.sf-auth h2.sub { margin:26px 0 12px; font-weight:500; font-size:18px; letter-spacing:2px; text-transform:uppercase; color:var(--gold-bright); }
.sf-auth .items { list-style:none; margin:0; padding:0; display:grid; gap:12px; }
.sf-auth .item { padding:12px 16px; border:1px solid var(--line); border-radius:12px; background:var(--field); }
.sf-auth .item-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.sf-auth .item-head strong { font-weight:500; font-size:17px; color:var(--gold-bright); letter-spacing:.5px; }
.sf-auth .item p { margin:8px 0; font-size:15px; letter-spacing:.3px; overflow-wrap:anywhere; }
.sf-auth .item .remark { color:#9be7a6; }
.sf-auth .item small { font-size:12.5px; letter-spacing:.5px; opacity:.7; }
.sf-auth .badge { display:inline-block; padding:3px 12px; font-size:12px; letter-spacing:1.2px; text-transform:uppercase; border-radius:999px; border:1px solid currentColor; }
.sf-auth .badge.wait { color:#f3c77e; } .sf-auth .badge.good { color:#9be7a6; } .sf-auth .badge.closed { color:#b9b0a6; }
.sf-auth .cgroup { margin-bottom:18px; }
.sf-auth .cgroup h3 { margin:0 0 10px; display:flex; align-items:center; gap:10px; font-weight:500; }
.sf-auth .cgroup h3 em { font-style:normal; font-size:14px; opacity:.7; }

/* ---------- RESPONSIVE: tablets & phones (full-screen menu) ---------- */
@media (max-width:1180px) {
  .sf-shell .brand, .sf-shell .nav-toggle { position:relative; z-index:2; }
  .sf-shell .nav-toggle { display:grid; place-items:center; flex:none; width:46px; height:46px; padding:0; cursor:pointer;
    border-radius:50%; color:var(--gold-bright); border:1px solid var(--gold);
    background:radial-gradient(circle at 50% 35%, rgba(181,27,28,.9), rgba(60,0,0,.85));
    box-shadow:0 0 0 3px rgba(20,0,0,.6), 0 0 0 4px rgba(243,199,126,.35), 0 0 16px rgba(255,60,30,.45); }
  .sf-shell .nav-toggle svg { width:22px; height:22px; stroke:currentColor; stroke-width:2; fill:none; stroke-linecap:round; overflow:visible; }
  .sf-shell .nav-toggle path { transform-origin:12px 12px; transition:transform .3s ease, opacity .2s; }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(1) { transform:rotate(45deg) translateY(5px); }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(2) { opacity:0; }
  .sf-shell .nav-toggle[aria-expanded="true"] path:nth-child(3) { transform:rotate(-45deg) translateY(-5px); }

  .sf-shell .topnav { position:fixed; inset:0; z-index:1; display:grid; gap:12px; grid-template-columns:repeat(2,minmax(0,1fr)); align-content:safe center;
    overflow-y:auto; overscroll-behavior:contain;
    padding:calc(84px + env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
    background:radial-gradient(ellipse 90% 50% at 50% 45%, rgba(181,27,28,.55), transparent 100%),
      repeating-linear-gradient(45deg, transparent 0 27px, rgba(243,199,126,.06) 27px 28px),
      repeating-linear-gradient(-45deg, transparent 0 27px, rgba(243,199,126,.06) 27px 28px), rgba(18,0,2,.97);
    opacity:0; visibility:hidden; transition:opacity .3s, visibility .3s; }
  .sf-shell .topnav.open { opacity:1; visibility:visible; }
  .sf-shell .topnav::before { content:"Crimson Coruscation"; grid-column:1/-1; justify-self:center; text-align:center; padding:0 8px 14px; margin-bottom:4px;
    font-family:"Cinzel",serif; font-weight:700; font-size:clamp(18px,6vw,28px); letter-spacing:1px; color:var(--gold-bright); text-shadow:0 0 14px rgba(255,90,30,.8);
    background:linear-gradient(90deg, transparent, var(--gold), transparent) bottom / 100% 1px no-repeat; }
  .sf-shell .nav-link { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; min-height:68px; padding:10px 6px; text-align:center; white-space:normal;
    font-family:"Cinzel",serif; font-weight:600; font-size:clamp(11px,3.4vw,15px); letter-spacing:.6px;
    background:linear-gradient(160deg, rgba(150,14,18,.75), rgba(55,0,2,.85)); border:1px solid rgba(243,199,126,.55); border-radius:14px;
    box-shadow:inset 0 0 0 3px rgba(30,0,0,.75), inset 0 0 0 4px rgba(243,199,126,.22), 0 6px 14px rgba(0,0,0,.35);
    transform:translateY(16px); opacity:0; transition:transform .35s ease, opacity .35s ease; }
  .sf-shell .nav-link::after { content:none; }
  .sf-shell .nav-link::before { content:""; width:6px; height:6px; background:var(--gold); transform:rotate(45deg); box-shadow:0 0 8px rgba(255,170,60,.9); }
  .sf-shell .nav-link.active { color:#3a0000; text-shadow:none; border-color:var(--gold-bright); background:linear-gradient(160deg,#ffe7ae,#e3a94f 60%,#b9772a); }
  .sf-shell .nav-link.active::before { background:#7a0000; box-shadow:none; }
  .sf-shell .nav-link:active { filter:brightness(1.3); }
  .sf-shell .topnav.open .nav-link { transform:none; opacity:1; }
  .sf-shell .topnav.open .nav-link:nth-child(2){transition-delay:.03s;} .sf-shell .topnav.open .nav-link:nth-child(3){transition-delay:.06s;}
  .sf-shell .topnav.open .nav-link:nth-child(4){transition-delay:.09s;} .sf-shell .topnav.open .nav-link:nth-child(5){transition-delay:.12s;}
  .sf-shell .topnav.open .nav-link:nth-child(6){transition-delay:.15s;} .sf-shell .topnav.open .nav-link:nth-child(7){transition-delay:.18s;}
  .sf-shell .topnav.open .nav-link:nth-child(8){transition-delay:.21s;} .sf-shell .topnav.open .nav-link:nth-child(9){transition-delay:.24s;}
  .sf-shell .topnav.open .nav-link:nth-child(10){transition-delay:.27s;} .sf-shell .topnav.open .nav-link:nth-child(11){transition-delay:.3s;}
  body:has(.topnav.open) { overflow:hidden !important; }
}
@media (max-height:500px) and (max-width:1180px) {
  .sf-shell .topnav { grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px; padding-top:calc(62px + env(safe-area-inset-top)); }
  .sf-shell .topnav::before { font-size:18px; padding-bottom:8px; }
  .sf-shell .nav-link { min-height:64px; padding:8px 2px; font-size:clamp(10px,1.5vw,13px); letter-spacing:.3px; }
}
@media (prefers-reduced-motion:reduce) {
  .sf-shell .topnav, .sf-shell .nav-link, .sf-shell .nav-toggle path { transition:none !important; }
}

/* ---------- RESPONSIVE: phones & short screens (home stacks with flexbox) ---------- */
@media (max-width:760px), (max-height:500px) and (max-width:1180px) {
  body:has(.sf-home) { overflow-x:hidden; overflow-y:auto; }
  .sf-home .frame { height:auto; min-height:100vh; min-height:100svh; box-shadow:none; }
  .sf-home .main-panel { position:relative; inset:auto; min-height:100vh; min-height:100svh; display:flex; flex-direction:column; align-items:center;
    padding:calc(76px + env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    background:radial-gradient(ellipse 85% 34% at 50% 40%, rgba(255,140,40,.30), rgba(200,30,20,.18) 55%, transparent 100%),
      repeating-linear-gradient(45deg, transparent 0 27px, rgba(243,199,126,.055) 27px 28px),
      repeating-linear-gradient(-45deg, transparent 0 27px, rgba(243,199,126,.055) 27px 28px),
      radial-gradient(ellipse 120% 40% at 50% 100%, rgba(181,27,28,.55), transparent 100%),
      linear-gradient(180deg, #1a0000 0%, #4b0300 42%, #2a0000 100%); }
  .sf-home .bg-video { width:100%; height:100%; height:100lvh; object-position:50% 50%; }
  .sf-shell .topbar { padding:calc(10px + env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 10px max(14px, env(safe-area-inset-left)); }
  .sf-shell .brand { width:88px; }
  .sf-home .hero-mark, .sf-home .divider, .sf-home .bottom-area { position:static; transform:none; }
  .sf-home .hero-mark { width:min(82vw,440px); min-width:0; margin-top:auto; }
  .sf-home .hero-mark img { max-height:42svh; object-fit:contain; }
  .sf-home .divider { width:min(60vw,320px); margin-top:14px; flex:none; }
  .sf-home .bottom-area { margin-top:auto; padding-top:24px; gap:18px; }
  .rb-btn { width:min(240px,70vw); }
  .sf-home .socials { gap:8px; }
  .sf-home .socials a { width:44px; height:44px; }
  .sf-home .socials svg { width:25px; height:25px; }
  .sf-home .socials .x-icon { font-size:27px; }

  .sf-auth .acard { padding:24px 18px 22px; }
  .sf-auth .grid, .sf-auth .profile { grid-template-columns:1fr; }
  .sf-auth h1 { font-size:22px; }
  .sf-auth .tab.out { margin-left:0; }
}
@media (max-width:760px) and (orientation:portrait) { .sf-home .hero-mark { width:min(64vw,380px); } }
@media (max-height:500px) and (max-width:1180px) {
  .sf-home .main-panel { padding-top:calc(58px + env(safe-area-inset-top)); padding-bottom:calc(8px + env(safe-area-inset-bottom)); }
  .sf-shell .topbar { padding-top:calc(6px + env(safe-area-inset-top)); padding-bottom:6px; }
  .sf-shell .brand { width:72px; }
  .sf-home .hero-mark { width:auto; }
  .sf-home .hero-mark img { width:auto; max-width:60vw; height:36svh; max-height:none; margin:0 auto; }
  .sf-home .divider { margin-top:6px; }
  .sf-home .bottom-area { padding-top:8px; gap:4px; }
  .rb-btn { width:180px; }
}
@media (max-width:640px) { .sf-auth .wrap { padding-top:84px; } }

/* ---------- touch: stop hover styles sticking ---------- */
@media (hover:none) {
  .sf-shell .nav-link:hover:not(.active) { color:var(--gold); text-shadow:none; }
  .sf-shell .nav-link:hover:not(.active)::after { transform:scaleX(0); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-gold { stroke:url(#rbGold); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-gfill { fill:url(#rbGold); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-pearls { stroke:url(#rbGold); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-frame { filter:drop-shadow(0 3px 4px rgba(0,0,0,.55)) drop-shadow(0 0 8px rgba(255,170,50,.25)); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-streak { opacity:.55; filter:blur(1.5px); }
  .rb-btn:hover:not(:active):not(.rb-clicked) .rb-label { filter:drop-shadow(0 2px 2px rgba(60,0,0,.7)); }
  .rb-btn:hover .rb-float i { animation:none; }
}
a, button { touch-action:manipulation; }
`;
