import { API_BASE, EVENT_CITY } from "./config";
import { SESSION_EXPIRED, tokenRejected } from "../tokenRejected";

export class ApiError extends Error {}

/* ---------------------------- low level ---------------------------- */
async function call(path, { method = "POST", body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Couldn't reach the server. Check your connection and try again.");
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body */
  }
  const code = json && json.code;
  const okCode = code === undefined || code === null || code === 0 || code === "0" || code === 200;
  if (!res.ok || !okCode) {
    if (tokenRejected(res.status, json)) throw new ApiError(SESSION_EXPIRED);
    const msg =
      (json && (json.message || json.error || json.msg)) ||
      `Request failed (${res.status}).`;
    throw new ApiError(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return json || {};
}

/* ----------------------------- helpers ----------------------------- */
function findArray(node, pred, depth = 0) {
  if (!node || depth > 5) return null;
  if (Array.isArray(node)) {
    if (node.length && node.every((x) => x && typeof x === "object") && node.some(pred)) return node;
    for (const x of node) {
      const r = findArray(x, pred, depth + 1);
      if (r) return r;
    }
    return node.length === 0 ? node : null;
  }
  if (typeof node === "object") {
    for (const v of Object.values(node)) {
      const r = findArray(v, pred, depth + 1);
      if (r) return r;
    }
  }
  return null;
}

export function normalizeGenres(json) {
  const data = json && json.data;
  if (!Array.isArray(data)) return [];
  if (data.every((d) => d && Array.isArray(d.events))) {
    return data.map((g) => ({ genre: g.genre, events: g.events }));
  }
  const map = new Map(); // flat event list -> group by genre
  data.forEach((e) => {
    if (!e || !e.genre) return;
    if (!map.has(e.genre)) map.set(e.genre, []);
    map.get(e.genre).push(e);
  });
  return [...map].map(([genre, events]) => ({ genre, events }));
}

/** Pull the ids of events the user is registered in, whatever shape the API returns. */
export function extractRegisteredIds(json, eventsById) {
  const items = findArray(json && (json.data ?? json), (x) => x && typeof x === "object") || [];
  const ids = new Set();
  const visit = (it) => {
    if (!it || typeof it !== "object") return;
    const explicit = [it.eventId, it.event_id, it.eventID, it.event && it.event.id];
    for (const c of explicit) {
      if (c != null && eventsById.has(Number(c))) return void ids.add(Number(c));
    }
    if (it.id != null && eventsById.has(Number(it.id))) {
      const ev = eventsById.get(Number(it.id));
      if (!it.name || it.name === ev.name) ids.add(Number(it.id));
    }
    Object.values(it).forEach((v) => {
      if (Array.isArray(v)) v.forEach(visit);
    });
  };
  items.forEach(visit);
  return { ids, count: items.length };
}

export function normalizeMembers(json) {
  const arr =
    findArray(json && (json.data ?? json), (x) => x && (x.sfId || x.sf_id || x.sfid || x.email)) || [];
  return arr
    .filter((m) => m && (m.sfId || m.sf_id || m.sfid || m.email))
    .map((m) => ({
      sfId: m.sfId || m.sf_id || m.sfid || "",
      email: m.email || "",
      name: m.name || m.userName || "",
      isAdmin: Boolean(m.isAdmin || m.is_admin || m.admin || m.is_leader || m.role === "admin"),
    }));
}

/* ------------------------------ endpoints ------------------------------ */
export const fetchGenres = async () => normalizeGenres(await call("/event", { method: "GET" }));

export const fetchRegistered = (token) => call("/user/registered_events", { body: { token } });

export const registerForEvent = (token, eventId, teamMembers) =>
  call("/event/register", { body: { token, eventCity: EVENT_CITY, eventId, teamMembers } });

export const addMembers = (token, eventId, teamMembers) =>
  call("/event/addMember", { body: { token, eventId, teamMembers } });

export const getMembers = async (token, eventId) =>
  normalizeMembers(await call("/event/getMembers", { body: { token, eventId } }));

export const deregisterMembers = (token, eventId, memberToDeregister) =>
  call("/event/deregister/member", { body: { token, eventId, memberToDeregister } });

export const deregisterTeam = (token, eventId) =>
  call("/event/deregister/team", { body: { token, eventId } });
