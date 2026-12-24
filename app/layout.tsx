"use client";
import { SESSION_EXPIRED, tokenRejected } from "./tokenRejected";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ReCAPTCHA from "react-google-recaptcha";
import { flushPendingToast } from "./toast";

type View = "home" | "signin" | "signup" | "account";
type Errors = Record<string, string>;
type FormEvent = React.FormEvent<HTMLFormElement>;
type FormChange = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
type Go = (view: View, notice?: string) => void;
type User = {
  sfId?: string; name?: string; email?: string; mobile?: string; college?: string;
  yop?: number | string; city?: string; state?: string; gender?: string; dob?: string;
  is_ca?: number | boolean;
};
type Session = { token: string; user: User };
type ApiPayload = { code?: number; message?: string; data?: unknown };
type ApiResult = { ok: boolean; status: number; message: string; data: ApiPayload | null };
type ApiCall = (path: string, body?: Record<string, unknown>) => Promise<ApiResult>;
type Idea = { id: number; title: string; idea: string; category: string; graded: number | boolean; createdAt?: string };
type Complaint = { id: number; type: string; issue: string; status: string; remarks?: string; created_at?: string };

/* ======================= CONFIG ======================= */
// Base URL for every endpoint (override in .env.local with NEXT_PUBLIC_API_BASE if needed)
const API_BASE = "https://masterapi.springfest.in/api/user";
// Google OAuth Web Client ID (put it in .env.local as NEXT_PUBLIC_GOOGLE_CLIENT_ID)
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
// reCAPTCHA v2 site key (put it in .env.local as NEXT_PUBLIC_RECAPTCHA_SITE_KEY)
const RECAPTCHA_SITE_KEY = "6LdXeOctAAAAAOSj5HONIcJr8Ebq8WOzYe35U2U0";
const SESSION_KEY = "sf_session";
// Where the homepage "Pay Now" button goes
const PAY_NOW_PATH = "/accommodation";

const links: [string, string, boolean?][] = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/schedule", "Schedule"],
  ["/gallery", "Gallery"],
  ["/aftermovie", "Aftermovie"],
  ["/artist", "Artists"],
  ["/accommodation", "Accommodation"],
  ["/merch", "Merch"],
  ["/faq", "FAQ"],
  ["https://sponsors.springfest.in/", "Sponsors", true],
  ["https://teams.springfest.in/", "Our Team", true],
];

const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
const SECURITY_QS = ["What was the name of your first pet?","What is your mother's maiden name?","What was the name of your primary school?","What is your favourite childhood nickname?","In which city were you born?"];
const GENDER_CODE: Record<string, string> = { Male: "M", Female: "F", Other: "O", "Prefer not to say": "N" };
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const fmtDate = (d?: string) => { try { return d ? new Date(d).toLocaleString() : ""; } catch (e) { return ""; } };

/* ======================= API LAYER ======================= */
// Every endpoint is a POST with a JSON body. Resolves to { ok, status, message, data }.
// The server answers { code: 0, ... } on success; any other code (or a non-2xx status) is a failure.
async function api(path: string, body?: Record<string, unknown>): Promise<ApiResult> {
  try {
    const res = await fetch(API_BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    let json: ApiPayload | null = null;
    try { json = await res.json(); } catch (e) { /* non-JSON response */ }
    const bad = !res.ok || (json && json.code !== undefined && json.code !== 0);
    if (bad && tokenRejected(res.status, json) && body?.token) return { ok: false, status: 401, message: SESSION_EXPIRED, data: json };
    if (bad) return { ok: false, status: res.status, message: (json && json.message) || "Something went wrong. Please try again.", data: json };
    return { ok: true, status: res.status, message: (json && json.message) || "", data: json };
  } catch (e) {
    return { ok: false, status: 0, message: "Network error. Check your connection and try again.", data: null };
  }
}

function objectValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function tokenClaims(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1];
    if (!part) return {};
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
    return objectValue(JSON.parse(new TextDecoder().decode(
      Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
    ))) || {};
  } catch { return {}; }
}

function normalizeUser(raw: Record<string, unknown>): User {
  const user: User = {};
  const fields: (keyof User)[] = ["sfId", "name", "email", "mobile", "college", "yop", "city", "state", "gender", "dob", "is_ca"];
  for (const field of fields) {
    const value = raw[field] ?? (field === "sfId" ? raw.sf_id : undefined);
    if (value !== undefined && value !== null) Object.assign(user, { [field]: value });
  }
  return user;
}

// The login endpoints may place the user in data, user, or the JWT claims.
function toSession(json: ApiPayload | null, email = ""): Session | null {
  const d = objectValue(json?.data);
  if (!d || typeof d.token !== "string" || !d.token) return null;
  const claims = tokenClaims(d.token);
  const nested = objectValue(d.data) || objectValue(d.user) || objectValue(d.profile) || {};
  const user = normalizeUser({ ...claims, ...d, ...nested });
  if (!user.email && email) user.email = email;
  return { token: d.token, user };
}

/* ======================= TOASTS ======================= */
// Any page can raise a toast without importing anything:
// window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message: "Registered!", type: "success" } }))  // or "error"
type ToastType = "success" | "error";
const toast = (message: string, type: ToastType = "success") => {
  window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message, type } }));
};
// For signed-in calls. A 401 is skipped here because the session-expired toast already covers it.
const toastResult = (r: ApiResult, success: string) => {
  if (r.ok) toast(success);
  else if (r.status !== 401) toast(r.message, "error");
};

function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; type: ToastType | "info" }[]>([]);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lastId = 0;
    const timers: number[] = [];
    const onToast = (e: Event) => {
      const { message, type = "success" } = (e as CustomEvent<{ message?: string; type?: ToastType | "info" }>).detail || {};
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

/* ======================= ICONS ======================= */
const EyeIcon = ({ off }: { off: boolean }) =>
  off ? (
    <svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
  ) : (
    <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  );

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
      <button ref={btnRef} className="nav-toggle" type="button" aria-label="Menu" aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      <nav ref={navRef} className={"topnav" + (open ? " open" : "")} id="topnav" aria-label="Main navigation" onClick={() => setOpen(false)}>
        {links.map(([href, label, external]) => external ? (
          <a key={href} href={href} className="nav-link" target="_blank" rel="noreferrer">{label}</a>
        ) : (
          <Link key={href} href={href} className={"nav-link" + (pathname === href ? " active" : "")} onClick={href === "/" ? onHome : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}

/* ======================= SIGN IN BUTTON (SVG) ======================= */
function SignInButton({ onClick, label = "Sign In" }: { onClick?: () => void; label?: string }) {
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

/* ======================= HOME BACKGROUND ======================= */
// All positions are percentages of the background image: [left, top, width]
const GLOWS = [[4.8,54.4,4.6],[18.5,50.6,3.6],[17.5,69.4,3.8],[25.9,38.3,2.6],[31.6,42,2.4],[30.4,63,2.4],[80,36.7,3],[85,45.3,3],[93.8,53,4.6],[87.8,73,3.8],[74.5,61,2.6],[67.2,64.8,2.6]];
const FALLS = [{ x: 46.5, y: 55, w: 6.2, h: 25, speed: 1 }];
const LANTERNS = [
  { src: "nl1", x: 5.5, w: 7, sway: 5, freq: 0.5 },
  { src: "nl2", x: 22, w: 4.6, sway: 6, freq: 0.62 },
  { src: "nl10", x: 87, w: 5, sway: 5, freq: 0.55 },
  { src: "nl6", x: 93, w: 5.5, sway: 4.5, freq: 0.47 },
];

// speed = % of the image width per second
const CLOUDS = [
  { src: "cloud7", x: -16, y: 9, w: 26, speed: 0.55 },
  { src: "cloud2", x: 40, y: 20, w: 20, speed: 0.8 },
  { src: "cloud5", x: 78, y: 13, w: 17, speed: 0.42 },
];

function makeStreak(stops: [number, string][]) {
  const c = document.createElement("canvas"); c.width = 8; c.height = 160;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 160);
  stops.forEach(([at, color]) => grad.addColorStop(at, color));
  g.fillStyle = grad; g.fillRect(0, 0, 8, 160);
  return c;
}

function HomeBackground() {
  const stageRef = useRef<HTMLDivElement>(null);

  // waterfalls, drifting clouds + swinging lanterns
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sprites = [
      makeStreak([[0, "rgba(190,240,255,0)"], [0.35, "rgba(210,248,255,.95)"], [1, "rgba(120,200,255,0)"]]),
      makeStreak([[0, "rgba(120,190,255,0)"], [0.5, "rgba(140,215,255,.8)"], [1, "rgba(90,150,255,0)"]]),
    ];
    const falls = Array.from(stage.querySelectorAll("canvas")).map((el, i) => ({
      el, speed: FALLS[i].speed, w: 0, h: 0,
      streaks: [] as { x: number; sw: number; len: number; v: number; op: number; phase: number; spr: HTMLCanvasElement }[],
    }));
    const lanterns = Array.from(stage.querySelectorAll<HTMLImageElement>(".sf-lantern")).map((el, i) => ({
      el, ...LANTERNS[i], phase: Math.random() * 6.28,
    }));

    const clouds = Array.from(stage.querySelectorAll<HTMLImageElement>(".sf-cloud")).map((el, i) => ({
      el, ...CLOUDS[i], phase: Math.random() * 6.28,
    }));

    const size = () => {
      falls.forEach((f) => {
        f.w = f.el.offsetWidth; f.h = f.el.offsetHeight;
        if (!f.w || !f.h) return;
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        f.el.width = Math.round(f.w * dpr); f.el.height = Math.round(f.h * dpr);
        f.el.getContext("2d")!.scale(dpr, dpr);
        f.streaks = Array.from({ length: Math.round(f.w / 2.2) * 2 }, () => ({
          x: Math.random() * f.w, sw: 0.8 + Math.random() * 3.2, len: 60 + Math.random() * 220,
          v: 420 + Math.random() * 340, op: 0.18 + Math.random() * 0.55,
          phase: Math.random() * 1000, spr: sprites[Math.random() < 0.45 ? 0 : 1],
        }));
      });
    };

    let raf = 0;
    let last = performance.now() / 1000;
    const frame = (now: number) => {
      const t = calm ? 0 : now / 1000;
      const dt = Math.max(0, Math.min(0.05, now / 1000 - last));
      last = now / 1000;
      if (!calm) clouds.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x > 104) c.x = -c.w - 6; // wrap round to the left
        c.el.style.left = c.x + "%";
        c.el.style.transform = `translateY(${Math.sin(t * 0.25 + c.phase) * 0.6}%)`;
      });
      falls.forEach((f) => {
        if (!f.w || !f.h) return;
        const ctx = f.el.getContext("2d")!;
        ctx.clearRect(0, 0, f.w, f.h);
        ctx.globalCompositeOperation = "lighter";
        f.streaks.forEach((s) => {
          const d = Math.abs(s.x / f.w - 0.5) * 2;
          const y = ((t * s.v * f.speed + s.phase) % (f.h + s.len)) - s.len;
          ctx.globalAlpha = s.op * (1 - d * d * 0.6);
          ctx.drawImage(s.spr, s.x - s.sw / 2, y, s.sw, s.len);
          ctx.drawImage(s.spr, s.x - s.sw / 2, y - (f.h + s.len), s.sw, s.len);
        });
      });
      if (!calm) lanterns.forEach((l) => {
        const rot = Math.sin(t * l.freq + l.phase) * l.sway;
        const bob = Math.sin(t * l.freq * 0.9 + l.phase) * 0.4;
        l.el.style.transform = `translateY(${bob}%) rotate(${rot}deg)`;
      });
      raf = requestAnimationFrame(frame);
    };

    size();
    window.addEventListener("resize", size);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);

  return (
    <div ref={stageRef} className="bg-art" aria-hidden="true">
      <picture>
        <source media="(max-width:767px)" srcSet="/assets/GlowingMoonBehindPagoda.webp" />
        <img className="bg-image" src="/assets/MoonlitPagodaLandscapewithWaterfall.webp" alt="" />
      </picture>
      {CLOUDS.map((c) => (
        <img key={c.src} className="sf-cloud" src={"/assets/" + c.src + ".webp"} alt="" style={{ left: c.x + "%", top: c.y + "%", width: c.w + "%" }} />
      ))}
      <div className="sf-moonglow" style={{ left: "77.15%", top: "27.1%", width: "30%" }} />
      <div className="sf-mist" style={{ left: "50%", top: "77%", width: "22%", height: "9%" }} />
      {GLOWS.map(([x, y, w]) => (
        <div key={x + "-" + y} className="sf-glow" style={{ left: x + "%", top: y + "%", width: w + "%" }} />
      ))}
      {FALLS.map((f) => (
        <canvas key={f.x} className="sf-fall" style={{ left: f.x + "%", top: f.y + "%", width: f.w + "%", height: f.h + "%" }} />
      ))}
      {LANTERNS.map((l) => (
        <img key={l.src} className="sf-lantern" src={"/assets/" + l.src + ".webp"} alt="" style={{ left: l.x + "%", width: l.w + "%" }} />
      ))}
    </div>
  );
}

/* ======================= HOME ======================= */
function Home({ onSignIn, onPay, loggedIn }: { onSignIn: () => void; onPay: () => void; loggedIn: boolean }) {
  return (
    <section className="main-panel" id="home">
      <div className="hero-mark">
        <img src="/assets/springfest-logo.webp" alt="Spring Fest — 68th Edition" />
      </div>
      <div className="divider" aria-hidden="true"><i /></div>

      <div className="bottom-area">
        <SignInButton label={loggedIn ? "Dashboard" : "Sign In"} onClick={() => setTimeout(onSignIn, 350)} />
        {loggedIn && <SignInButton label="Pay Now" onClick={() => setTimeout(onPay, 350)} />}
        <div className="socials" aria-label="Social media links">
          <a href="https://www.facebook.com/springfest.iitkgp" aria-label="Facebook" title="Facebook"><svg viewBox="0 0 24 24"><path d="M13.7 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.5V13h2.8v8h3.4z" /></svg></a>
          <a href="https://www.instagram.com/iitkgp.springfest/" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" className="stroke"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.7" cy="6.6" r=".9" className="fill" /></svg></a>
          <a href="https://x.com/springfest_kgp" aria-label="X" title="X" className="x-icon">𝕏</a>
          <a href="https://www.youtube.com/c/SpringFestForever" aria-label="YouTube" title="YouTube"><svg viewBox="0 0 24 24"><path d="M23 7.1a3 3 0 0 0-2.1-2.2C19 4.4 12 4.4 12 4.4s-7 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.2c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.2 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9zM9.7 15.7V8.3l6.2 3.7z" /></svg></a>
          <a href="https://www.linkedin.com/company/spring-fest/posts/?feedView=all" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24"><path d="M4.2 3.2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM2.5 9h3.4v12H2.5zM8 9h3.2v1.6h.1A3.5 3.5 0 0 1 14.5 8c3.5 0 4.2 2.3 4.2 5.3V21h-3.4v-6.8c0-1.6 0-3.6-2.2-3.6s-2.5 1.7-2.5 3.5V21H8z" /></svg></a>
        </div>
      </div>
    </section>
  );
}

/* ======================= SHARED FORM PIECES ======================= */
function Field({ label, req, error, full, children }: { label: string; req?: boolean; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={"field" + (full ? " full" : "") + (error ? " invalid" : "")}>
      {label && <label>{label} {req && <span className="req">*</span>}</label>}
      {children}
      <div className="msg">{error || ""}</div>
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: React.ChangeEventHandler<HTMLInputElement>; placeholder?: string; autoComplete?: string }) {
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

function AuthHeader({ title }: { title: string }) {
  return (
    <>
      <img className="alogo" src="/assets/springfest-logo.webp" alt="Spring Fest — 68th Edition" />
      <h1>{title}</h1>
      <div className="divider" aria-hidden="true"><i /></div>
    </>
  );
}

/* ---------- Google Sign-In (Google Identity Services) ---------- */
function GoogleButton({ onToken, disabled }: { onToken: (token: string) => void; disabled: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    const init = () => {
      const g = (window as any).google;
      if (cancelled || !g || !g.accounts || !box.current) return;
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (resp: { credential?: string }) => { if (resp && resp.credential) cb.current(resp.credential); },
      });
      g.accounts.id.renderButton(box.current, {
        theme: "filled_black", size: "large", shape: "rectangular", text: "continue_with",
        width: Math.min(400, Math.max(200, box.current.offsetWidth || 340)),
      });
    };
    if ((window as any).google && (window as any).google.accounts) { init(); return () => { cancelled = true; }; }
    let s = document.getElementById("gsi-script");
    if (!s) {
      s = document.createElement("script");
      s.id = "gsi-script";
      (s as HTMLScriptElement).src = "https://accounts.google.com/gsi/client";
      (s as HTMLScriptElement).async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", init);
    return () => { cancelled = true; s && s.removeEventListener("load", init); };
  }, []);

  if (!GOOGLE_CLIENT_ID)
    return (
      <button className="btn google" type="button" disabled title="Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local">
        Google sign-in not configured
      </button>
    );
  return <div className={"gbtn" + (disabled ? " disabled" : "")} ref={box} />;
}

/* ======================= SIGN IN ======================= */
function SignIn({ go, notice, onSession }: { go: Go; notice: string; onSession: (session: Session) => void }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [msg, setMsg] = useState(notice || "");

  useEffect(() => { setMsg(notice || ""); }, [notice]);

  const finish = (r: ApiResult, fallbackEmail = "") => {
    const sess = r.ok ? toSession(r.data, fallbackEmail) : null;
    if (sess) { onSession(sess); toast("Signed in successfully."); return; }
    const failure = r.ok ? "Login failed. Please try again." : r.message;
    setSrv(failure);
    toast(failure, "error");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    if (!email.trim()) n.email = "Email is required"; else if (!isEmail(email.trim())) n.email = "Enter a valid email";
    if (!pw) n.pw = "Password is required";
    setErr(n); setSrv(""); setMsg("");
    if (Object.keys(n).length) return;
    setBusy(true);
    const r = await api("/login", { email: email.trim(), password: pw });
    setBusy(false);
    finish(r, email.trim());
  };

  const google = async (credential: string) => {
    setSrv(""); setMsg(""); setBusy(true);
    const r = await api("/login/google", { token: credential });
    setBusy(false);
    finish(r);
  };

  if (forgot)
    return (
      <ForgotPassword
        initialEmail={email}
        onBack={() => setForgot(false)}
        onDone={() => { setForgot(false); setPw(""); setMsg("Password updated. Please sign in with your new password."); }}
      />
    );

  return (
    <section className="acard">
      <AuthHeader title="Sign In" />
      <form onSubmit={submit} noValidate>
        {msg && <div className="ok">{msg}</div>}
        {srv && <div className="errbox" role="alert">{srv}</div>}
        <Field label="Email" req error={err.email}>
          <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setErr((x) => ({ ...x, email: "" })); }} />
        </Field>
        <Field label="Password" req error={err.pw}>
          <PasswordInput value={pw} autoComplete="current-password" placeholder="Enter your password" onChange={(e) => { setPw(e.target.value); setErr((x) => ({ ...x, pw: "" })); }} />
        </Field>
        <div className="row"><a className="lnk" href="#" onClick={(e) => { e.preventDefault(); setForgot(true); }}>Forgot password?</a></div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : "Sign In"}</button>
        <div className="or">OR</div>
        <GoogleButton onToken={google} disabled={busy} />
      </form>
      <div className="foot">New here? <a href="#" onClick={(e) => { e.preventDefault(); go("signup"); }}>Create new profile</a></div>
    </section>
  );
}

/* ======================= FORGOT PASSWORD (OTP flow) ======================= */
// Step 1: request an OTP
//   - with security Q&A  -> POST /forgotPassword/requestOtp   { email, security_question, security_answer }
//   - without Q&A        -> POST /forgotPassword/otpRemoveQA  { email }
// Step 2: POST /forgotPassword/verifyOtp { email, otp, password }
// Limits: 5 OTP requests per hour per user. A wrong OTP invalidates the flow: a new OTP must be requested.
function ForgotPassword({ initialEmail, onBack, onDone }: { initialEmail: string; onBack: () => void; onDone: () => void }) {
  const [step, setStep] = useState(1);
  const [useQA, setUseQA] = useState(true);
  const [f, setF] = useState({ email: initialEmail || "", sq: "", sa: "", otp: "", pw: "", confirm: "" });
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: FormChange) => {
    const v = k === "otp" ? e.target.value.replace(/\D/g, "") : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const requestOtp = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    const email = f.email.trim();
    n.email = !email ? "Email is required" : !isEmail(email) ? "Enter a valid email" : "";
    if (useQA) {
      n.sq = f.sq ? "" : "Select your security question";
      n.sa = f.sa.trim() ? "" : "Security answer is required";
    }
    setErr(n); setSrv(""); setInfo("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = useQA
      ? await api("/forgotPassword/requestOtp", { email, security_question: f.sq, security_answer: f.sa.trim() })
      : await api("/forgotPassword/otpRemoveQA", { email });
    setBusy(false);
    if (!r.ok) { setSrv(r.message); toast(r.message, "error"); return; }
    setInfo(r.message || "OTP sent to your email.");
    toast("OTP sent to your email.");
    setF((x) => ({ ...x, otp: "", pw: "", confirm: "" }));
    setStep(2);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    n.otp = !f.otp ? "Enter the OTP" : !/^\d{4,8}$/.test(f.otp) ? "Enter the numeric OTP from your email" : "";
    n.pw = !f.pw ? "New password is required" : (f.pw.length < 8 || !/[A-Za-z]/.test(f.pw) || !/\d/.test(f.pw)) ? "At least 8 characters with letters and numbers" : "";
    n.confirm = !f.confirm ? "Confirm your password" : f.confirm !== f.pw ? "Passwords do not match" : "";
    setErr(n); setSrv(""); setInfo("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await api("/forgotPassword/verifyOtp", { email: f.email.trim(), otp: f.otp, password: f.pw });
    setBusy(false);
    if (!r.ok) {
      // A wrong OTP invalidates the old one, so the user has to start over with a fresh OTP.
      setStep(1);
      setSrv((r.message || "OTP verification failed.") + " Please request a new OTP.");
      toast(r.message || "OTP verification failed.", "error");
      return;
    }
    toast("Password reset successfully.");
    onDone();
  };

  return (
    <section className="acard">
      <AuthHeader title="Forgot Password" />
      {step === 1 ? (
        <>
          <p className="note">
            {useQA
              ? "Enter your registered email and security answer and we'll email you an OTP."
              : "Enter your registered email and we'll email you an OTP."}
          </p>
          <form onSubmit={requestOtp} noValidate>
            {srv && <div className="errbox" role="alert">{srv}</div>}
            <Field label="Email" req error={err.email}>
              <input type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} />
            </Field>
            {useQA && (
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
            <div className="row">
              <a className="lnk" href="#" onClick={(e) => { e.preventDefault(); setUseQA((q) => !q); setErr({}); setSrv(""); }}>
                {useQA ? "Forgot your security answer?" : "I remember my security answer"}
              </a>
            </div>
            <p className="hint">You can request up to 5 OTPs per hour.</p>
            <button className="btn" type="submit" disabled={busy}>{busy ? "Sending..." : "Send OTP"}</button>
          </form>
        </>
      ) : (
        <>
          <p className="note">Enter the OTP sent to <b>{f.email.trim()}</b> and choose a new password.</p>
          <form onSubmit={verify} noValidate>
            {info && <div className="ok">{info}</div>}
            {srv && <div className="errbox" role="alert">{srv}</div>}
            <Field label="OTP" req error={err.otp}>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="Enter OTP" value={f.otp} onChange={set("otp")} />
            </Field>
            <Field label="New Password" req error={err.pw}>
              <PasswordInput value={f.pw} autoComplete="new-password" placeholder="Min 8 chars, letters & numbers" onChange={set("pw")} />
            </Field>
            <Field label="Confirm Password" req error={err.confirm}>
              <PasswordInput value={f.confirm} autoComplete="new-password" placeholder="Re-enter password" onChange={set("confirm")} />
            </Field>
            <p className="hint">A wrong OTP cancels this attempt; you will need to request a new one.</p>
            <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : "Reset Password"}</button>
          </form>
        </>
      )}
      <div className="foot">
        <a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); step === 2 ? setStep(1) : onBack(); }}>
          &larr; {step === 2 ? "Back" : "Back to Sign in"}
        </a>
      </div>
    </section>
  );
}

/* ======================= SIGN UP ======================= */
const EMPTY = { name: "", email: "", password: "", confirm: "", gender: "", dob: "", mobile: "", year: "", college: "", addr: "", state: "", city: "", sq: "", sa: "" };

function SignUp({ go, onRegistered }: { go: Go; onRegistered: (notice: string) => void }) {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [busy, setBusy] = useState(false);
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const set = (k: keyof typeof f) => (e: FormChange) => {
    let v = e.target.value;
    if (k === "mobile") v = v.replace(/\D/g, "");
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: "" }));
  };

  const y = new Date().getFullYear();
  const years = [];
  for (let i = y - 5; i <= y + 8; i++) years.push(i);

  let s = 0; const p = f.password;
  if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  const strColor = ["#e53a36", "#e53a36", "#f3a94d", "#d9c84a", "#6fd08c"][s];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const t = (k: keyof typeof f) => f[k].trim();
    const n: Errors = {};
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
    n.captcha = captchaToken ? "" : "Please complete the captcha";
    setErr(n); setSrv("");
    if (Object.values(n).some(Boolean)) return;

    setBusy(true);
    const r = await api("/register_user", {
      name: t("name"),
      password: p,
      gender: GENDER_CODE[f.gender] || "O",
      email: t("email"),
      dob: f.dob,                 // YYYY-MM-DD
      mobile: t("mobile"),
      yop: Number(f.year),
      college: t("college"),
      addr: t("addr"),
      city: t("city"),
      state: f.state,
      security_question: f.sq,
      security_answer: t("sa"),
      captcha: captchaToken, // reCAPTCHA token; the backend verifies it with Google
    });
    setBusy(false);
    if (!r.ok) {
      setSrv(r.message);
      toast(r.message, "error");
      // reCAPTCHA tokens are single-use, so reset the widget after any failed attempt
      recaptchaRef.current && recaptchaRef.current.reset();
      setCaptchaToken("");
      return;
    }
    toast("Account created successfully.");
    onRegistered("Account created successfully. Please sign in.");
  };

  return (
    <section className="acard wide">
      <AuthHeader title="Create New Profile" />
      <form onSubmit={submit} noValidate>
        {srv && <div className="errbox" role="alert">{srv}</div>}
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
            {RECAPTCHA_SITE_KEY ? (
              <ReCAPTCHA
                ref={recaptchaRef}
                sitekey={RECAPTCHA_SITE_KEY}
                theme="dark"
                onChange={(t) => { setCaptchaToken(t || ""); setErr((x) => ({ ...x, captcha: "" })); }}
                onExpired={() => setCaptchaToken("")}
              />
            ) : (
              <div className="errbox">Captcha not configured. Set NEXT_PUBLIC_RECAPTCHA_SITE_KEY in .env.local</div>
            )}
          </Field>
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Creating account..." : "Sign Up"}</button>
      </form>
      <div className="foot">Already registered? <a href="#" onClick={(e) => { e.preventDefault(); go("signin"); }}>Sign in</a></div>
    </section>
  );
}

/* ======================= ACCOUNT (after login) ======================= */
const STATUS_CLASS: Record<string, string> = { "In Progress": "prog", Resolved: "res", Closed: "closed" };

// One component per complaint status: "In Progress" | "Resolved" | "Closed"
const StatusInProgress = () => <span className="badge prog">In Progress</span>;
const StatusResolved = () => <span className="badge res">Resolved</span>;
const StatusClosed = () => <span className="badge closed">Closed</span>;
function StatusBadge({ status }: { status: string }) {
  if (status === "Resolved") return <StatusResolved />;
  if (status === "Closed") return <StatusClosed />;
  if (status === "In Progress") return <StatusInProgress />;
  return <span className={"badge " + (STATUS_CLASS[status] || "closed")}>{status || "Unknown"}</span>;
}

function Account({ session, onLogout }: { session: Session; onLogout: (notice?: string) => void }) {
  const [tab, setTab] = useState("profile");
  const { token, user } = session;

  // Every authenticated call sends the token; a 401 means the session expired.
  const call: ApiCall = async (path, body) => {
    const r = await api(path, { ...(body || {}), token });
    if (!r.ok && r.status === 401) onLogout("Your session expired. Please sign in again.");
    return r;
  };

  const tabs = [["profile", "Profile"], ["password", "Password"], ["ideas", "Ideas"], ["complaints", "Complaints"]];

  return (
    <section className="acard wide">
      <AuthHeader title={"Welcome, " + (user.name || "Guest")} />
      <div className="tabs" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === "profile" && <ProfileTab user={user} />}
      {tab === "password" && <PasswordTab user={user} call={call} />}
      {tab === "ideas" && <IdeasTab call={call} />}
      {tab === "complaints" && <ComplaintsTab call={call} />}
      <div className="foot"><a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); onLogout(); }}>Sign out</a></div>
    </section>
  );
}

function ProfileTab({ user }: { user: User }) {
  const rows: [string, string | number | boolean | null | undefined][] = [
    ["Spring Fest ID", user.sfId], ["Name", user.name], ["Email", user.email], ["Mobile", user.mobile],
    ["College", user.college], ["Year of Passing", user.yop], ["City", user.city], ["State", user.state],
    ["Gender", user.gender], ["Date of Birth", user.dob ? String(user.dob).slice(0, 10) : ""],
    ["Campus Ambassador", user.is_ca ? "Yes" : "No"],
  ];
  return (
    <div className="info">
      {rows.map(([k, v]) => (
        <div key={k}><small>{k}</small><b>{v === undefined || v === null || v === "" ? "-" : String(v)}</b></div>
      ))}
    </div>
  );
}

function PasswordTab({ user, call }: { user: User; call: ApiCall }) {
  const [f, setF] = useState({ email: typeof user.email === "string" ? user.email : "", old: "", pw: "", confirm: "" });
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: FormChange) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    n.email = !isEmail(f.email.trim()) ? "Enter your account email" : "";
    n.old = !f.old ? "Current password is required" : "";
    n.pw = !f.pw ? "New password is required" : (f.pw.length < 8 || !/[A-Za-z]/.test(f.pw) || !/\d/.test(f.pw)) ? "At least 8 characters with letters and numbers" : "";
    n.confirm = !f.confirm ? "Confirm your password" : f.confirm !== f.pw ? "Passwords do not match" : "";
    setErr(n); setSrv(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await call("/changePassword", { email: f.email.trim(), oldPassword: f.old, newPassword: f.pw, password: f.pw });
    setBusy(false);
    toastResult(r, "Password updated.");
    if (!r.ok) { setSrv(r.message); return; }
    setOk(r.message || "Password updated successfully.");
    setF((x) => ({ ...x, old: "", pw: "", confirm: "" }));
  };

  return (
    <form onSubmit={submit} noValidate>
      {ok && <div className="ok">{ok}</div>}
      {srv && <div className="errbox" role="alert">{srv}</div>}
      {!(typeof user.email === "string" && isEmail(user.email)) && <Field label="Account Email" req error={err.email}>
        <input type="email" autoComplete="username" value={f.email} onChange={set("email")} placeholder="you@example.com" />
      </Field>}
      <Field label="Current Password" req error={err.old}>
        <PasswordInput value={f.old} autoComplete="current-password" placeholder="Enter your current password" onChange={set("old")} />
      </Field>
      <Field label="New Password" req error={err.pw}>
        <PasswordInput value={f.pw} autoComplete="new-password" placeholder="Min 8 chars, letters & numbers" onChange={set("pw")} />
      </Field>
      <Field label="Confirm Password" req error={err.confirm}>
        <PasswordInput value={f.confirm} autoComplete="new-password" placeholder="Re-enter password" onChange={set("confirm")} />
      </Field>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Updating..." : "Change Password"}</button>
    </form>
  );
}

function IdeasTab({ call }: { call: ApiCall }) {
  const [list, setList] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ title: "", idea: "", category: "" });
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: FormChange) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const load = useCallback(async () => {
    const r = await call("/ideas/fetchIdeas", {});
    if (r.ok) setList(Array.isArray(r.data?.data) ? r.data.data : []); else setSrv(r.message);
    setLoading(false);
  }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    n.title = f.title.trim() ? "" : "Title is required";
    n.idea = f.idea.trim() ? "" : "Describe your idea";
    n.category = f.category.trim() ? "" : "Category is required";
    setErr(n); setSrv(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await call("/ideas/submitIdeas", { title: f.title.trim(), idea: f.idea.trim(), category: f.category.trim() });
    setBusy(false);
    toastResult(r, "Idea submitted.");
    if (!r.ok) { setSrv(r.message); return; }
    setOk(r.message || "Idea submitted.");
    setF({ title: "", idea: "", category: "" });
    load();
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        {ok && <div className="ok">{ok}</div>}
        {srv && <div className="errbox" role="alert">{srv}</div>}
        <Field label="Title" req error={err.title}>
          <input type="text" placeholder="Idea title" value={f.title} onChange={set("title")} />
        </Field>
        <Field label="Category" req error={err.category}>
          <input type="text" placeholder="e.g. Technology" value={f.category} onChange={set("category")} />
        </Field>
        <Field label="Idea" req error={err.idea}>
          <textarea placeholder="Describe your idea" value={f.idea} onChange={set("idea")} />
        </Field>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Submitting..." : "Submit Idea"}</button>
      </form>
      <h2 className="sub">Your Ideas</h2>
      <div className="items">
        {loading && <p className="note">Loading...</p>}
        {!loading && !list.length && <p className="note">You have not submitted any ideas yet.</p>}
        {list.map((it) => (
          <div className="item" key={it.id}>
            <h3>{it.title}</h3>
            <p>{it.idea}</p>
            <div className="meta">
              <span>{it.category}</span>
              <span className={"badge " + (it.graded ? "res" : "prog")}>{it.graded ? "Graded" : "Pending"}</span>
              <span>{fmtDate(it.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function ComplaintsTab({ call }: { call: ApiCall }) {
  const [list, setList] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ type: "", issue: "" });
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const set = (k: keyof typeof f) => (e: FormChange) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const load = useCallback(async () => {
    const r = await call("/complaints/fetchComplaints", {});
    if (r.ok) setList(Array.isArray(r.data?.data) ? r.data.data : []); else setSrv(r.message);
    setLoading(false);
  }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n: Errors = {};
    n.type = f.type.trim() ? "" : "Complaint type is required";
    n.issue = f.issue.trim() ? "" : "Describe the issue";
    setErr(n); setSrv(""); setOk("");
    if (Object.values(n).some(Boolean)) return;
    setBusy(true);
    const r = await call("/complaints/submitComplaints", { type: f.type.trim(), issue: f.issue.trim() });
    setBusy(false);
    toastResult(r, "Complaint submitted.");
    if (!r.ok) { setSrv(r.message); return; }
    setOk(r.message || "Complaint submitted.");
    setF({ type: "", issue: "" });
    load();
  };

  const cancel = async (id: number) => {
    if (!window.confirm("Cancel this complaint?")) return;
    setSrv(""); setOk(""); setCancelling(id);
    const r = await call("/complaints/cancelComplaints", { id });
    setCancelling(null);
    toastResult(r, "Complaint cancelled.");
    if (!r.ok) { setSrv(r.message); return; }
    setOk("Complaint cancelled.");
    load();
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        {ok && <div className="ok">{ok}</div>}
        {srv && <div className="errbox" role="alert">{srv}</div>}
        <Field label="Type" req error={err.type}>
          <input type="text" placeholder="e.g. Payment, Login, Accommodation" value={f.type} onChange={set("type")} />
        </Field>
        <Field label="Issue" req error={err.issue}>
          <textarea placeholder="Describe your issue" value={f.issue} onChange={set("issue")} />
        </Field>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Submitting..." : "Submit Complaint"}</button>
      </form>
      <h2 className="sub">Your Complaints</h2>
      <div className="items">
        {loading && <p className="note">Loading...</p>}
        {!loading && !list.length && <p className="note">You have not raised any complaints.</p>}
        {list.map((it) => (
          <div className="item" key={it.id}>
            <h3>{it.type}</h3>
            <p>{it.issue}</p>
            {it.remarks && <p><small>Remarks:</small> {it.remarks}</p>}
            <div className="meta">
              <StatusBadge status={it.status} />
              <span>{fmtDate(it.created_at)}</span>
              {it.status === "In Progress" && (
                <button className="btn sm" type="button" disabled={cancelling === it.id} onClick={() => cancel(it.id)}>
                  {cancelling === it.id ? "Cancelling..." : "Cancel"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ======================= ROOT LAYOUT ======================= */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [view, setView] = useState<View>("home"); // home | signin | signup | account
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState<Session | null>(null); // { token, user }
  const isHome = pathname === "/";

  // Restore a saved session
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const s = objectValue(JSON.parse(raw));
        if (s && typeof s.token === "string" && s.token) {
          const storedUser = objectValue(s.user) || {};
          setSession({ token: s.token, user: normalizeUser({ ...tokenClaims(s.token), ...storedUser }) });
        }
      }
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => {
    if (pathname === "/" && new URLSearchParams(window.location.search).get("login") === "1") {
      setView("signin");
      window.history.replaceState({}, "", "/");
    }
  }, [pathname]);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const go: Go = (v, msg = "") => { setNotice(msg); setView(v); };

  const onSession = (s: Session) => {
    setSession(s);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
    go("home");
  };
  const onLogout = (msg = "") => {
    setSession(null);
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    go("signin", typeof msg === "string" ? msg : "");
    if (msg) toast(msg, "error"); else toast("Signed out.");
  };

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
        <div className={"sf-shell sf-" + mode + (pathname === "/maps" ? " sf-maps-route" : pathname === "/events" ? " sf-events-route" : pathname === "/dashboard" ? " sf-dashboard-route" : pathname === "/schedule" ? " sf-schedule-route" : pathname === "/aftermovie" ? " sf-aftermovie-route" : pathname === "/faq" ? " sf-faq-route" : "")}>
          {mode !== "page" && <HomeBackground />}
          {mode !== "auth" && <Topbar pathname={pathname} onHome={() => go("home")} />}
          {mode === "home" && (
            <div className="sf-home"><div className="frame">
              <Home loggedIn={!!session} onSignIn={() => (session ? router.push("/dashboard") : go("signin"))} onPay={() => router.push(PAY_NOW_PATH)} />
            </div></div>
          )}
          {mode === "auth" && (
            <div className="sf-auth">
              <div className="shade" aria-hidden="true" />
              <main className="wrap">
                <div className="sf-stack">
                  <button className="sf-back" type="button" onClick={() => go("home")}>&larr; Back</button>
                  {view === "signup" ? (
                    <SignUp go={go} onRegistered={(m) => go("signin", m)} />
                    ) : view === "account" && session ? (
                    <Account session={session} onLogout={onLogout} />
                    ) : (
                  <SignIn go={go} notice={notice} onSession={onSession} />
                 )}
                </div>
              </main>
            </div>
          )}
          {mode === "page" && <main className="sf-content">{children}</main>}
          <Toaster />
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
  --line:rgba(224,119,91,.42); --glass:rgba(14,0,0,1); --field:rgba(10,0,0,.55); --err:#ff8a80;
  position:relative; min-height:100vh; color:var(--gold);
}
.sf-auth { position:relative; }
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
.sf-fall { position:absolute; mix-blend-mode:screen; filter:hue-rotate(-22deg) saturate(1.2) brightness(1.04);
  -webkit-mask-image:linear-gradient(to right, transparent, #000 22%, #000 78%, transparent), linear-gradient(to bottom, transparent, #000 12%, #000 82%, transparent);
  -webkit-mask-composite:source-in;
  mask-image:linear-gradient(to right, transparent, #000 22%, #000 78%, transparent), linear-gradient(to bottom, transparent, #000 12%, #000 82%, transparent);
  mask-composite:intersect; }
/* top = 96px from the top of the screen, just below the 84px menu bar */
.sf-lantern { position:absolute; top:calc((var(--artH) - var(--vh)) / 2 + 96px); height:auto; transform-origin:top center; filter:drop-shadow(0 0 16px rgba(255,120,40,.55)); }
.sf-cloud { position:absolute; height:auto; opacity:.2; }
@media (prefers-reduced-motion:reduce) { .sf-glow, .sf-mist, .sf-moonglow { animation:none; } }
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

/* ---------- AUTH (sign in / sign up / account) ---------- */
.sf-auth .shade { position:fixed; inset:0; z-index:0; pointer-events:none; background:radial-gradient(ellipse at 50% 50%, rgba(20,0,0,.5) 0%, rgba(20,0,0,.15) 75%); }
.sf-auth .wrap { position:relative; z-index:1; display:flex; justify-content:center; align-items:center; min-height:100vh; padding:80px 16px 40px; }
.sf-auth .acard { width:100%; max-width:440px; padding:30px 30px 26px; background:var(--glass); border:1px solid var(--line); border-radius:16px;
  backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); box-shadow:0 10px 40px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,180,130,.06); }
.sf-auth .acard.wide { max-width:760px; }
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
.sf-auth .captcha { display:flex; gap:10px; align-items:center; }
.sf-auth .captcha canvas { flex:none; height:44px; width:150px; border-radius:10px; border:1px solid var(--line); background:#1a0000; }
.sf-auth .captcha input { flex:1; min-width:0; }
.sf-auth .icon-btn { flex:none; width:44px; height:44px; display:grid; place-items:center; color:var(--gold); background:var(--field); border:1px solid var(--line); border-radius:10px; cursor:pointer; transition:.2s; }
.sf-auth .icon-btn:hover { border-color:var(--red-hot); color:var(--gold-bright); }
.sf-auth .icon-btn svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
.sf-auth .btn { height:48px; width:100%; cursor:pointer; text-transform:uppercase; letter-spacing:2.4px; font:500 17px "Oswald",sans-serif; color:#ffe9b8;
  background:radial-gradient(ellipse at 50% 35%, #c8171c, #8a0d12 75%); border:1px solid #f3c77e; border-radius:10px;
  box-shadow:0 0 0 3px rgba(243,199,126,.12), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.2); transition:.2s; }
.sf-auth .btn:hover { box-shadow:0 0 16px rgba(255,60,40,.6), 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.25); transform:translateY(-1px); color:#fff; }
.sf-auth .btn:disabled { opacity:.6; cursor:not-allowed; transform:none; box-shadow:none; }
.sf-auth .btn.sm { height:32px; width:auto; padding:0 14px; font-size:12.5px; letter-spacing:1.4px; margin-left:auto; }
.sf-auth .btn.google { display:flex; align-items:center; justify-content:center; gap:12px; background:var(--field); letter-spacing:1.2px; font-size:15px; border-color:var(--line); box-shadow:none; color:var(--gold-bright); }
.sf-auth .btn.google:hover { border-color:var(--red-hot); box-shadow:0 0 12px rgba(255,40,35,.4); }
.sf-auth .btn.google svg { width:20px; height:20px; flex:none; }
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
.sf-auth .info { display:grid; grid-template-columns:1fr 1fr; gap:14px 18px; }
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

/* ---------- RESPONSIVE: tablets & phones (full-screen menu) ---------- */
@media (max-width:1180px) {
  .sf-shell .brands, .sf-shell .nav-toggle { position:relative; z-index:2; }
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
  .sf-shell .topnav.open .nav-link:nth-child(10){transition-delay:.27s;}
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
  html:has(.sf-home), body:has(.sf-home) { height:100%; min-height:0; overflow:hidden; overscroll-behavior:none; }
  .sf-shell.sf-home { height:100vh; height:100dvh; min-height:0; overflow:hidden; }
  .sf-shell > .sf-home { height:100%; }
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
  .rb-btn { width:min(240px,70vw); }
  .sf-home .socials { gap:8px; }
  .sf-home .socials a { width:44px; height:44px; }
  .sf-home .socials svg { width:25px; height:25px; }
  .sf-home .socials .x-icon { font-size:27px; }

  .sf-auth .acard { padding:24px 18px 22px; }
  .sf-auth .grid, .sf-auth .info { grid-template-columns:1fr; }
  .sf-auth h1 { font-size:22px; }
}
@media (max-width:767px) { .bg-art { --artW:100vw; --artH:var(--vh); } .sf-fall { display:none; } }
/* Mobile art has its moon elsewhere. --moonArtW is the width the image is drawn at under object-fit:cover (assumes a 941x1672 image). */
@media (max-width:767px) {
  .sf-moonglow { --moonArtW:max(100vw, var(--vh) * 941 / 1672);
    left:calc(50% + var(--moonArtW) * .153) !important; top:calc(50% - var(--moonArtW) * .287) !important; width:calc(var(--moonArtW) * .555) !important; }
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
  .rb-btn { width:180px; }
  .sf-home .main-panel:has(.rb-btn + .rb-btn) .hero-mark img { height:28svh; }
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
.sf-auth .sf-stack { width:100%; max-width:440px; }
.sf-auth .sf-stack:has(> .acard.wide) { max-width:760px; }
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
