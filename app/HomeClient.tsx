"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReCAPTCHA from "react-google-recaptcha";
import { useRouter } from "next/navigation";
import { useHomeShell, type View } from "./home-shell-context";
import { toast } from "./toast";
import { SESSION_EXPIRED, tokenRejected } from "./tokenRejected";
import HomePaymentModal from "./HomePaymentModal";
import { SfIdBarcode } from "./SfIdBarcode";
import {
  ApiError,
  addMembers as addEventMembers,
  deregisterMembers as deregisterEventMembers,
  deregisterTeam as deregisterEventTeam,
  extractRegisteredEvents,
  fetchGenres,
  fetchRegistered,
  getMembers as getEventMembers,
} from "./events/api";

type Errors = Record<string, string>;
type FormEvent = React.FormEvent<HTMLFormElement>;
type FormChange = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
type Go = (view: View, notice?: string) => void;
type User = {
  id?: number | string; sfId?: string; name?: string; email?: string; mobile?: string; college?: string;
  yop?: number | string; city?: string; state?: string; gender?: string; dob?: string;
  is_ca?: number | boolean; payment_status?: boolean | number | string; picture?: string;
};
type Session = { token: string; user: User };
type ApiPayload = { code?: number | string; message?: string; error?: string; msg?: string; data?: unknown };
type ApiResult = { ok: boolean; status: number; message: string; data: ApiPayload | null };
type ApiCall = (path: string, body?: Record<string, unknown>) => Promise<ApiResult>;
type Idea = { id: number; title: string; idea: string; category: string; graded: number | boolean; createdAt?: string };
type Complaint = {
  id?: number | string;
  complaint_id?: number | string;
  complaintId?: number | string;
  complaints_id?: number | string;
  complaintsId?: number | string;
  type: string;
  issue: string;
  status: string;
  remarks?: string;
  created_at?: string;
};
type EventDetails = {
  id: number;
  name?: string;
  genre?: string;
  tagline?: string;
  min_participation?: number;
  max_participation?: number;
  is_group?: boolean;
  event_status?: boolean;
};
type RegisteredMember = { sfId: string; email: string; name: string; isAdmin: boolean };
type RegisteredEventItem = {
  eventId: number;
  name: string;
  genre: string;
  groupId: number | string | null;
  isGroup: boolean;
  event: EventDetails | null;
  members: RegisteredMember[];
};
type GoogleAccountsWindow = Window & {
  google?: {
    accounts?: {
      id: {
        initialize: (opts: { client_id: string; callback: (resp: { credential?: string }) => void }) => void;
        renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
      };
    };
  };
};

/* ======================= CONFIG ======================= */
// Base URL for every endpoint (override in .env.local with NEXT_PUBLIC_API_BASE if needed)
const API_BASE = "https://masterapi.springfest.in/api/user";
// Google OAuth Web Client ID (put it in .env.local as NEXT_PUBLIC_GOOGLE_CLIENT_ID)
const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
// reCAPTCHA v2 site key (put it in .env.local as NEXT_PUBLIC_RECAPTCHA_SITE_KEY)
const RECAPTCHA_SITE_KEY = "6LdXeOctAAAAAOSj5HONIcJr8Ebq8WOzYe35U2U0";
const SESSION_KEY = "sf_session";

const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
const SECURITY_QS = ["What was the name of your first pet?","What is your mother's maiden name?","What was the name of your primary school?","What was your favourite childhood nickname?","In which city were you born?"];
const GENDER_CODE: Record<string, string> = { Male: "M", Female: "F", Other: "O", "Prefer not to say": "N" };
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const fmtDate = (d?: string) => { try { return d ? new Date(d).toLocaleString() : ""; } catch { return ""; } };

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
    try { json = await res.json(); } catch { /* non-JSON response */ }
    const code = json?.code;
    const okCode = code === undefined || code === null || code === 0 || code === "0";
    const bad = !res.ok || !okCode;
    const msg =
      (json && (
        (typeof json.message === "string" && json.message) ||
        (typeof json.error === "string" && json.error) ||
        (typeof json.msg === "string" && json.msg)
      )) ||
      (res.status ? `Request failed (${res.status}).` : "Something went wrong. Please try again.");
    if (bad && body?.token && tokenRejected(res.status, json)) return { ok: false, status: 401, message: SESSION_EXPIRED, data: json };
    if (bad) return { ok: false, status: res.status, message: msg, data: json };
    return { ok: true, status: res.status, message: typeof json?.message === "string" ? json.message : "", data: json };
  } catch {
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

const DEFAULT_AVATAR = "/assets/default-avatar.svg";
const PICTURE_KEYS = ["picture", "avatar", "avatarUrl", "avatar_url", "image", "imageUrl", "image_url", "profileImage", "profile_image", "profilePic", "profile_pic", "photo", "photoUrl", "photo_url", "img"] as const;

function safeImageUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (/^(https?:\/\/|\/|data:image\/)/i.test(trimmed)) return trimmed;
  return "";
}

function normalizeUser(raw: Record<string, unknown>): User {
  const user: User = {};
  const fields: (keyof User)[] = ["id", "sfId", "name", "email", "mobile", "college", "yop", "city", "state", "gender", "dob", "is_ca", "payment_status"];
  for (const field of fields) {
    const value =
      raw[field] ??
      (field === "id"
        ? (raw.userId ?? raw.user_id)
        : field === "sfId"
        ? (raw.sf_id ?? raw.sfid)
        : field === "is_ca"
        ? (raw.isCA ?? raw.isCa)
        : field === "payment_status"
        ? raw.paymentStatus
        : undefined);
    if (value !== undefined && value !== null) Object.assign(user, { [field]: value });
  }
  for (const key of PICTURE_KEYS) {
    const pic = safeImageUrl(raw[key]);
    if (pic) { user.picture = pic; break; }
  }
  return user;
}

function pickToken(obj: Record<string, unknown> | null): string {
  if (!obj) return "";
  for (const key of ["token", "accessToken", "jwt"]) {
    const val = obj[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return "";
}

// The login endpoints may place the user in data, user, or the JWT claims.
function toSession(json: ApiPayload | null, email = ""): Session | null {
  const root = objectValue(json);
  const d = objectValue(root?.data);
  const nested =
    objectValue(d?.data) ||
    objectValue(d?.user) ||
    objectValue(d?.profile) ||
    objectValue(root?.user) ||
    objectValue(root?.profile) ||
    {};
  const token = pickToken(d) || pickToken(nested) || pickToken(root);
  if (!token) return null;
  const claims = tokenClaims(token);
  const user = normalizeUser({ ...claims, ...(root || {}), ...(d || {}), ...nested });
  if (!user.email && email) user.email = email;
  return { token, user };
}

// For signed-in calls. A 401 is skipped here because the session-expired toast already covers it.
const toastResult = (r: ApiResult, success: string) => {
  if (r.ok) toast(success);
  else if (r.status !== 401) toast(r.message, "error");
};

/* ======================= ICONS ======================= */
const EyeIcon = ({ off }: { off: boolean }) =>
  off ? (
    <svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
  ) : (
    <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  );

/* ======================= SIGN IN BUTTON (SVG) ======================= */
function SignInButton({ onClick, label = "Sign In" }: { onClick?: () => void; label?: string }) {
  const [clicked, setClicked] = useState(false);
  const handle = () => {
    setClicked(false);
    requestAnimationFrame(() => {
      setClicked(true);
      setTimeout(() => setClicked(false), 700);
    });
    if (onClick) onClick();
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
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    cb.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    const init = () => {
      const g = (window as GoogleAccountsWindow).google;
      if (cancelled || !g || !g.accounts || !box.current) return;
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (resp: { credential?: string }) => { if (resp && resp.credential) cb.current(resp.credential); },
      });
      box.current.innerHTML = "";
      g.accounts.id.renderButton(box.current, {
        theme: "filled_black", size: "large", shape: "rectangular", text: "continue_with",
        width: Math.min(400, Math.max(200, box.current.offsetWidth || 340)),
      });
    };
    if ((window as GoogleAccountsWindow).google?.accounts) { init(); return () => { cancelled = true; }; }
    let s = document.getElementById("gsi-script") as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement("script");
      s.id = "gsi-script";
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      document.head.appendChild(s);
    }
    const onErr = () => {
      s?.remove();
      if (!cancelled) setLoadError(true);
    };
    s.addEventListener("load", init);
    s.addEventListener("error", onErr);
    return () => {
      cancelled = true;
      s?.removeEventListener("load", init);
      s?.removeEventListener("error", onErr);
    };
  }, []);

  if (!GOOGLE_CLIENT_ID)
    return (
      <button className="btn google" type="button" disabled title="Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local">
        Google sign-in not configured
      </button>
    );
  if (loadError)
    return (
      <button className="btn google" type="button" disabled>
        Could not load Google Sign-In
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

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMsg(notice || ""); }, [notice]);

  const finish = (r: ApiResult, fallbackEmail = "", fallbackPicture = "") => {
    const sess = r.ok ? toSession(r.data, fallbackEmail) : null;
    if (sess) {
      if (!sess.user.picture && fallbackPicture) sess.user.picture = fallbackPicture;
      onSession(sess);
      toast("Signed in successfully.");
      return;
    }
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
    finish(r, "", safeImageUrl(tokenClaims(credential).picture));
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
      recaptchaRef.current?.reset();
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
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey={RECAPTCHA_SITE_KEY}
              theme="dark"
              onChange={(t) => { setCaptchaToken(t || ""); setErr((x) => ({ ...x, captcha: "" })); }}
              onExpired={() => setCaptchaToken("")}
            />
          </Field>
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Creating account..." : "Sign Up"}</button>
      </form>
      <div className="foot">Already registered? <a href="#" onClick={(e) => { e.preventDefault(); go("signin"); }}>Sign in</a></div>
    </section>
  );
}

/* ======================= ACCOUNT (after login) ======================= */
function StatusBadge({ status }: { status: string }) {
  const norm = status?.trim().toLowerCase();
  if (norm === "resolved") return <span className="badge res">Resolved</span>;
  if (norm === "closed") return <span className="badge closed">Closed</span>;
  if (norm === "in progress") return <span className="badge prog">In Progress</span>;
  return <span className="badge closed">{status || "Unknown"}</span>;
}

function Account({ session, onLogout }: { session: Session; onLogout: (notice?: string) => void }) {
  const [tab, setTab] = useState("profile");
  const [showEvents, setShowEvents] = useState(false);
  const { token, user } = session;

  // Every authenticated call sends the token; a 401 means the session expired.
  const call: ApiCall = useCallback(async (path, body) => {
    const r = await api(path, { ...(body || {}), token });
    if (!r.ok && r.status === 401) onLogout("Your session expired. Please sign in again.");
    return r;
  }, [token, onLogout]);

  const tabs = [["profile", "Profile"], ["password", "Password"], ["ideas", "Ideas"], ["complaints", "Complaints"]];

  return (
    <section className="acard wide">
      <AuthHeader title={"Welcome, " + (user.name || "Guest")} />
      <div className="tabs" role="tablist">
        {tabs.map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={!showEvents && tab === k}
            className={"tab" + (!showEvents && tab === k ? " on" : "")}
            onClick={() => { setTab(k); setShowEvents(false); }}
          >
            {l}
          </button>
        ))}
      </div>
      {showEvents ? (
        <RegisteredEventsTab session={session} onLogout={onLogout} onBack={() => setShowEvents(false)} />
      ) : (
        <>
          {tab === "profile" && <ProfileTab user={user} onOpenEvents={() => setShowEvents(true)} />}
          {tab === "password" && <PasswordTab user={user} call={call} />}
          {tab === "ideas" && <IdeasTab call={call} />}
          {tab === "complaints" && <ComplaintsTab call={call} userEmail={user.email} />}
        </>
      )}
      <div className="foot"><a href="#" style={{ margin: 0 }} onClick={(e) => { e.preventDefault(); onLogout(); }}>Sign out</a></div>
    </section>
  );
}

function ProfileTab({ user, onOpenEvents }: { user: User; onOpenEvents: () => void }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const avatarSrc = user.picture && user.picture !== failedSrc ? user.picture : DEFAULT_AVATAR;

  const rows: [string, string | number | boolean | null | undefined][] = [
    ["Spring Fest ID", user.sfId], ["Name", user.name], ["Email", user.email], ["Mobile", user.mobile],
    ["College", user.college], ["Year of Passing", user.yop], ["City", user.city], ["State", user.state],
    ["Gender", user.gender], ["Date of Birth", user.dob ? String(user.dob).slice(0, 10) : ""],
    ["Campus Ambassador", user.is_ca ? "Yes" : "No"],
  ];
  return (
    <div className="profile-layout">
      <div className="info">
        {rows.map(([k, v]) => (
          <div key={k}><small>{k}</small><b>{v === undefined || v === null || v === "" ? "-" : String(v)}</b></div>
        ))}
      </div>
      <aside className="profile-aside">
        <div className="avatar-frame">
          <img
            src={avatarSrc}
            alt={user.name ? `${user.name} profile image` : "Default profile image"}
            referrerPolicy="no-referrer"
            onError={() => {
              if (user.picture && avatarSrc === user.picture) setFailedSrc(user.picture);
            }}
          />
        </div>
        <div className="profile-meta">
          <span className="profile-role">{user.is_ca ? "Campus Ambassador" : "Participant"}</span>
        </div>
        {user.sfId ? (
          <SfIdBarcode sfId={user.sfId} />
        ) : (
          <span className="profile-id">Spring Fest</span>
        )}
        <button className="btn profile-ev-btn" type="button" onClick={onOpenEvents}>
          Registered Events
        </button>
      </aside>
    </div>
  );
}

function participationSummary(ev: EventDetails | null, isGroup: boolean) {
  if (!ev) return isGroup ? "Group event" : "Solo event";
  const min = Math.max(1, ev.min_participation || 1);
  const max = Math.max(min, ev.max_participation || min);
  if (max === 1) return "Solo";
  if (min === max) return `Team of ${min}`;
  return `Team of ${min}–${max}`;
}

function RegisteredEventCard({
  item,
  session,
  onLogout,
  onChanged,
}: {
  item: RegisteredEventItem;
  session: Session;
  onLogout: (notice?: string) => void;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<RegisteredMember[]>(item.members);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [memberErr, setMemberErr] = useState("");
  const [addForm, setAddForm] = useState({ sfId: "", email: "" });
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const max = Math.max(1, item.event?.max_participation || (item.isGroup ? 10 : 1));
  const canAdd = item.isGroup && max > 1 && members.length < max;

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    setMemberErr("");
    try {
      const list = (await getEventMembers(session.token, item.eventId)) as RegisteredMember[];
      setMembers(list);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout("Your session expired. Please sign in again.");
        return;
      }
      setMemberErr(err instanceof Error ? err.message : "Could not load team members.");
    } finally {
      setLoadingMembers(false);
    }
  }, [session.token, item.eventId, onLogout]);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    setConfirmKey(null);
    setMsg(null);
    if (next) void loadMembers();
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const sfId = addForm.sfId.trim().toUpperCase();
    const email = addForm.email.trim();
    if (!sfId) { setMsg({ type: "error", text: "Enter the member's SF ID." }); return; }
    if (!isEmail(email)) { setMsg({ type: "error", text: "Enter a valid member email." }); return; }
    setBusy(true); setMsg(null);
    try {
      await addEventMembers(session.token, item.eventId, [{ sfId, email }]);
      setAddForm({ sfId: "", email: "" });
      setMsg({ type: "ok", text: `${sfId} added to your team.` });
      toast(`${sfId} added to team.`);
      await loadMembers();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) { onLogout("Your session expired. Please sign in again."); return; }
      const m = err instanceof Error ? err.message : "Could not add member.";
      setMsg({ type: "error", text: m });
      toast(m, "error");
    } finally {
      setBusy(false);
    }
  };

  const removeMember = async (m: RegisteredMember) => {
    const key = `rm:${m.sfId || m.email}`;
    if (confirmKey !== key) { setConfirmKey(key); return; }
    setBusy(true); setMsg(null);
    try {
      await deregisterEventMembers(session.token, item.eventId, [{ email: m.email, sfId: m.sfId }]);
      toast(`${m.sfId || m.email} removed.`);
      setConfirmKey(null);
      if (members.length <= 1) await onChanged();
      else await loadMembers();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) { onLogout("Your session expired. Please sign in again."); return; }
      const errMsg = err instanceof Error ? err.message : "Could not remove member.";
      setMsg({ type: "error", text: errMsg });
      toast(errMsg, "error");
    } finally {
      setBusy(false);
    }
  };

  const deregister = async () => {
    const solo = members.length <= 1;
    const key = solo ? "leave" : "team";
    if (confirmKey !== key) { setConfirmKey(key); return; }
    setBusy(true); setMsg(null);
    try {
      if (solo) {
        const me = members[0] || { email: session.user.email || "", sfId: session.user.sfId || "" };
        await deregisterEventMembers(session.token, item.eventId, [{ email: me.email, sfId: me.sfId }]);
        toast("Deregistered from event.");
      } else {
        await deregisterEventTeam(session.token, item.eventId);
        toast("Team deregistered from event.");
      }
      setConfirmKey(null);
      await onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) { onLogout("Your session expired. Please sign in again."); return; }
      const errMsg = err instanceof Error ? err.message : "Could not deregister.";
      setMsg({ type: "error", text: errMsg });
      toast(errMsg, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="item">
      <div className="ev-top">
        <div>
          <h3>{item.name}</h3>
          <p className="ev-sub">
            {participationSummary(item.event, item.isGroup)}
            {item.groupId !== null && item.groupId !== "" ? ` · Group ID: ${item.groupId}` : ""}
            {item.event?.tagline?.trim() ? ` · ${item.event.tagline.trim()}` : ""}
          </p>
        </div>
        <div className="ev-badges">
          {item.genre && <span className="badge prog">{item.genre}</span>}
          <span className={"badge " + (item.isGroup ? "prog" : "res")}>
            {item.isGroup ? "Group" : "Solo"}
          </span>
          <button className="btn sm" type="button" onClick={toggleOpen} style={{ marginLeft: 0 }}>
            {open ? "Hide" : item.isGroup ? "Team & Manage" : "Manage"}
          </button>
        </div>
      </div>

      {open && (
        <div className="ev-manage">
          {loadingMembers && <p className="note">Loading members...</p>}
          {memberErr && <div className="errbox" role="alert">{memberErr}</div>}

          {members.length > 0 && (
            <ul className="ev-members">
              {members.map((m) => {
                const me = Boolean(m.sfId && session.user.sfId && m.sfId.toUpperCase() === session.user.sfId.toUpperCase());
                const key = `rm:${m.sfId || m.email}`;
                return (
                  <li className="ev-member" key={m.sfId || m.email}>
                    <div>
                      <b>{m.name || m.sfId}{me ? " (You)" : ""}{m.isAdmin ? " · Leader" : ""}</b>
                      <small>{m.sfId}{m.email ? ` · ${m.email}` : ""}</small>
                    </div>
                    {members.length > 1 && !me && (
                      <button
                        className="btn sm"
                        type="button"
                        disabled={busy}
                        onClick={() => removeMember(m)}
                      >
                        {confirmKey === key ? "Confirm" : "Remove"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {canAdd && (
            <form className="ev-add-row" onSubmit={handleAdd} noValidate>
              <input
                type="text"
                aria-label="New member SF ID"
                placeholder="SF ID (e.g. SF0006)"
                value={addForm.sfId}
                onChange={(e) => setAddForm((x) => ({ ...x, sfId: e.target.value }))}
              />
              <input
                type="email"
                aria-label="New member email"
                placeholder="Member email"
                value={addForm.email}
                onChange={(e) => setAddForm((x) => ({ ...x, email: e.target.value }))}
              />
              <button className="btn sm" type="submit" disabled={busy}>
                {busy ? "Adding..." : "Add Member"}
              </button>
            </form>
          )}

          {msg && <div className={msg.type === "error" ? "errbox" : "ok"}>{msg.text}</div>}

          <div className="meta">
            <button
              className="btn sm"
              type="button"
              disabled={busy}
              onClick={deregister}
              style={{ marginLeft: "auto" }}
            >
              {confirmKey === "leave" || confirmKey === "team"
                ? "Confirm Deregister"
                : members.length > 1
                ? "Deregister Team"
                : "Deregister"}
            </button>
            {(confirmKey === "leave" || confirmKey === "team") && (
              <button
                className="btn sm"
                type="button"
                disabled={busy}
                onClick={() => setConfirmKey(null)}
                style={{ marginLeft: 0, background: "transparent", borderColor: "var(--line)" }}
              >
                Keep
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function RegisteredEventsTab({
  session,
  onLogout,
  onBack,
}: {
  session: Session;
  onLogout: (notice?: string) => void;
  onBack: () => void;
}) {
  const [list, setList] = useState<RegisteredEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const [regRes, genresRes] = await Promise.all([
        fetchRegistered(session.token),
        fetchGenres().catch(() => []),
      ]);
      const byId = new Map<number, EventDetails>();
      for (const g of genresRes as { genre?: string; events?: EventDetails[] }[]) {
        for (const ev of g.events || []) {
          if (ev?.id != null) byId.set(Number(ev.id), { ...ev, genre: ev.genre || g.genre });
        }
      }
      const { events } = extractRegisteredEvents(regRes, byId) as { events: RegisteredEventItem[] };
      setList(events);
      setErr("");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout("Your session expired. Please sign in again.");
        return;
      }
      const msg = error instanceof Error ? error.message : "Could not load registered events.";
      if (/no\s+(?:events?|registrations?)\s+(?:found|registered)|not\s+registered/i.test(msg)) {
        setList([]);
        setErr("");
      } else {
        setErr(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [session.token, onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <div className="reg-head">
        <div>
          <h2 className="sub" style={{ marginTop: 0 }}>Registered Events {!loading && !err ? `(${list.length})` : ""}</h2>
        </div>
        <div className="reg-actions-bar">
          <button
            className="btn sm"
            type="button"
            disabled={loading}
            onClick={() => { setLoading(true); void load(); }}
            style={{ marginLeft: 0, background: "transparent", borderColor: "var(--line)" }}
          >
            Refresh
          </button>
          <Link className="btn sm" href="/events" style={{ marginLeft: 0 }}>Browse Events</Link>
          <button className="btn sm" type="button" onClick={onBack} style={{ marginLeft: 0 }}>
            &larr; Back to Profile
          </button>
        </div>
      </div>

      {err && <div className="errbox" role="alert">{err}</div>}
      <div className="items">
        {loading && <p className="note">Loading your registered events...</p>}
        {!loading && !err && !list.length && (
          <div className="item" style={{ textAlign: "center" }}>
            <p style={{ marginBottom: 12 }}>You have not registered for any events yet.</p>
            <Link className="btn sm" href="/events" style={{ margin: "0 auto" }}>Explore Events</Link>
          </div>
        )}
        {!loading && list.map((item) => (
          <RegisteredEventCard
            key={item.eventId}
            item={item}
            session={session}
            onLogout={onLogout}
            onChanged={async () => { setLoading(true); await load(); }}
          />
        ))}
      </div>
    </>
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
  }, [call]);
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

function getComplaintId(it: Complaint): number | string | null {
  for (const raw of [it.id, it.complaint_id, it.complaintId, it.complaints_id, it.complaintsId]) {
    if (raw === undefined || raw === null) continue;
    if (typeof raw === "number") {
      if (Number.isFinite(raw) && raw > 0) return raw;
      continue;
    }
    const trimmed = String(raw).trim();
    if (!trimmed) continue;
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : trimmed;
  }
  return null;
}

function ComplaintsTab({ call, userEmail }: { call: ApiCall; userEmail?: string }) {
  const [list, setList] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ type: "", issue: "" });
  const [err, setErr] = useState<Errors>({});
  const [srv, setSrv] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [cancelErr, setCancelErr] = useState<{ key: string; message: string } | null>(null);
  const set = (k: keyof typeof f) => (e: FormChange) => { setF((x) => ({ ...x, [k]: e.target.value })); setErr((x) => ({ ...x, [k]: "" })); };

  const load = useCallback(async () => {
    const r = await call("/complaints/fetchComplaints", {});
    if (r.ok) setList(Array.isArray(r.data?.data) ? r.data.data : []); else setSrv(r.message);
    setLoading(false);
  }, [call]);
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

  const cancel = async (it: Complaint, itemKey: string) => {
    const complaintId = getComplaintId(it);
    if (complaintId === null) {
      const msg = "Complaint ID is missing from the server response.";
      setSrv(msg);
      setCancelErr({ key: itemKey, message: msg });
      toast(msg, "error");
      return;
    }
    setSrv(""); setOk(""); setCancelErr(null); setCancelling(itemKey);
    try {
      let r = await call("/complaints/cancelComplaints", { id: complaintId });
      // Fallback if backend validates an alias key (e.g. complaintId/complaint_id) or email alongside id
      if (!r.ok && r.status !== 401 && r.status !== 0 && /requ?ir|missing/i.test(r.message)) {
        r = await call("/complaints/cancelComplaints", {
          id: complaintId,
          complaintId,
          complaint_id: complaintId,
          complaints_id: complaintId,
          complaintsId: complaintId,
          ...(userEmail ? { email: userEmail } : {}),
        });
      }
      toastResult(r, "Complaint cancelled.");
      if (!r.ok) {
        setSrv(r.message);
        setCancelErr({ key: itemKey, message: r.message });
        return;
      }
      setConfirmKey(null);
      setOk("Complaint cancelled.");
      await load();
    } finally {
      setCancelling(null);
    }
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
        {list.map((it, idx) => {
          const cid = getComplaintId(it);
          const itemKey = cid !== null ? String(cid) : `row-${idx}`;
          const statusNorm = it.status?.trim().toLowerCase();
          const canCancel = statusNorm === "in progress" || statusNorm === "pending" || statusNorm === "open";
          const isConfirming = confirmKey === itemKey;
          const isCancelling = cancelling === itemKey;
          return (
            <div className="item" key={itemKey}>
              <h3>{it.type}</h3>
              <p>{it.issue}</p>
              {it.remarks && <p><small>Remarks:</small> {it.remarks}</p>}
              <div className="meta">
                <StatusBadge status={it.status} />
                <span>{fmtDate(it.created_at)}</span>
                {canCancel && (
                  <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8, alignItems: "center" }}>
                    {isConfirming ? (
                      <>
                        <button
                          className="btn sm"
                          type="button"
                          disabled={isCancelling}
                          onClick={() => cancel(it, itemKey)}
                          style={{ marginLeft: 0 }}
                        >
                          {isCancelling ? "Cancelling..." : "Confirm"}
                        </button>
                        <button
                          className="btn sm"
                          type="button"
                          disabled={isCancelling}
                          onClick={() => { setConfirmKey(null); setCancelErr(null); }}
                          style={{ marginLeft: 0, background: "transparent", borderColor: "var(--line)" }}
                        >
                          Keep
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn sm"
                        type="button"
                        disabled={isCancelling}
                        onClick={() => { setCancelErr(null); setConfirmKey(itemKey); }}
                        style={{ marginLeft: 0 }}
                      >
                        Cancel
                      </button>
                    )}
                  </span>
                )}
              </div>
              {cancelErr?.key === itemKey && (
                <div className="errbox" role="alert" style={{ marginTop: 10 }}>{cancelErr.message}</div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ======================= HOME PAGE CLIENT ======================= */
export default function HomeClient() {
  const { view, notice, go } = useHomeShell();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null); // { token, user }
  const [payModalOpen, setPayModalOpen] = useState(false);

  // Restore a saved session
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const s = objectValue(JSON.parse(raw));
        if (s && typeof s.token === "string" && s.token) {
          const storedUser = objectValue(s.user) || {};
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setSession({ token: s.token, user: normalizeUser({ ...tokenClaims(s.token), ...storedUser }) });
        }
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const onSession = (s: Session) => {
    setSession(s);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* ignore */ }
    go("home");
  };
  const onLogout = useCallback((msg = "") => {
    setPayModalOpen(false);
    setSession(null);
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    go("signin", typeof msg === "string" ? msg : "");
    if (msg) toast(msg, "error"); else toast("Signed out.");
  }, [go]);

  const handlePaymentSuccess = useCallback((mode: "Individual" | "Contingent") => {
    if (mode !== "Individual") return;
    setSession((prev) => {
      if (!prev) return prev;
      const next: Session = { ...prev, user: { ...prev.user, payment_status: true } };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const closePayModal = useCallback(() => setPayModalOpen(false), []);
  const openPayModal = useCallback(() => setPayModalOpen(true), []);

  return (
    <>
      <HomeBackground />
      {view === "home" ? (
        <div className="sf-home"><div className="frame">
          <Home loggedIn={!!session} onSignIn={() => (session ? router.push("/dashboard") : go("signin"))} onPay={openPayModal} />
          {session && payModalOpen && (
            <HomePaymentModal
              session={session}
              onClose={closePayModal}
              onLogout={onLogout}
              onPaid={handlePaymentSuccess}
            />
          )}
        </div></div>
      ) : (
        <div className="sf-auth">
          <div className="shade" aria-hidden="true" />
          <div className="wrap">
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
          </div>
        </div>
      )}
    </>
  );
}
