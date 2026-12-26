import { API_BASE, EVENT_CITY } from "./config";
import { SESSION_EXPIRED, tokenRejected } from "../tokenRejected";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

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
    if (tokenRejected(res.status, json)) throw new ApiError(SESSION_EXPIRED, 401);
    const msg =
      (json && (json.message || json.error || json.msg)) ||
      `Request failed (${res.status}).`;
    throw new ApiError(typeof msg === "string" ? msg : JSON.stringify(msg), res.status);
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

const REG_SKIP_KEYS = new Set(["members", "teamMembers", "team_members", "member", "user", "leader"]);

function pushRegisteredEntry(byEventId, eventId, raw, ev, groupHint) {
  const id = Number(eventId);
  if (!Number.isFinite(id) || id <= 0) return;
  const existing = byEventId.get(id);
  const obj = raw && typeof raw === "object" ? raw : {};
  const nestedEv = obj.event && typeof obj.event === "object" ? obj.event : {};
  const resolvedEv = ev || (nestedEv.id != null ? nestedEv : null);
  const groupId = obj.groupId ?? obj.group_id ?? obj.teamId ?? obj.team_id ?? existing?.groupId ?? null;
  const rawType = String(obj.registrationType ?? obj.registration_type ?? obj.type ?? obj.mode ?? "").toLowerCase();
  const explicitGroup =
    obj.is_group !== undefined
      ? Boolean(obj.is_group)
      : obj.isGroup !== undefined
      ? Boolean(obj.isGroup)
      : /group|team/.test(rawType)
      ? true
      : /solo|individual/.test(rawType)
      ? false
      : groupHint !== null
      ? groupHint
      : groupId != null && groupId !== ""
      ? true
      : undefined;
  const isGroup =
    explicitGroup !== undefined
      ? explicitGroup
      : Boolean(existing?.isGroup ?? (resolvedEv?.is_group || Number(resolvedEv?.max_participation) > 1));
  const rawMembers = obj.members || obj.teamMembers || obj.team_members;
  const inlineMembers = Array.isArray(rawMembers) ? normalizeMembers({ data: rawMembers }) : existing?.members || [];
  const name =
    resolvedEv?.name ||
    obj.eventName ||
    obj.event_name ||
    nestedEv.name ||
    obj.name ||
    existing?.name ||
    `Event #${id}`;
  const genre = resolvedEv?.genre || obj.genre || nestedEv.genre || existing?.genre || "";
  byEventId.set(id, {
    eventId: id,
    name: String(name).trim(),
    genre: String(genre).trim(),
    groupId: groupId ?? null,
    isGroup,
    event: resolvedEv || existing?.event || null,
    members: inlineMembers,
  });
}

/** Parse registered event records from /user/registered_events regardless of nesting/shape. */
export function extractRegisteredEvents(json, eventsById = new Map()) {
  const byEventId = new Map();
  let rawObjectCount = 0;

  const visit = (node, depth = 0, keyHint = null) => {
    if (!node || depth > 6) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (typeof item === "number" || (typeof item === "string" && /^\d+$/.test(item.trim()))) {
          const num = Number(item);
          if (eventsById.has(num)) pushRegisteredEntry(byEventId, num, null, eventsById.get(num), keyHint);
        } else {
          visit(item, depth + 1, keyHint);
        }
      }
      return;
    }
    if (typeof node === "object") {
      if (depth > 0) rawObjectCount++; // the outer envelope is not a registration
      const explicit = [
        node.eventId,
        node.event_id,
        node.eventID,
        node.event && node.event.id,
        node.event && node.event.eventId,
        node.event && node.event.event_id,
      ];
      for (const c of explicit) {
        if (c != null && String(c).trim() !== "" && Number.isFinite(Number(c))) {
          const num = Number(c);
          pushRegisteredEntry(byEventId, num, node, eventsById.get(num), keyHint);
          return;
        }
      }
      if (node.id != null && Number.isFinite(Number(node.id))) {
        const num = Number(node.id);
        const ev = eventsById.get(num);
        if (ev && (!node.name || String(node.name).trim() === String(ev.name).trim())) {
          pushRegisteredEntry(byEventId, num, node, ev, keyHint);
          return;
        }
        if (
          !eventsById.size &&
          (node.genre != null ||
            node.event_status !== undefined ||
            node.min_participation !== undefined ||
            node.groupId !== undefined ||
            node.group_id !== undefined)
        ) {
          pushRegisteredEntry(byEventId, num, node, null, keyHint);
          return;
        }
      }
      for (const [k, v] of Object.entries(node)) {
        if (REG_SKIP_KEYS.has(k)) continue;
        const nextHint = /group|team/i.test(k) ? true : /solo|individual/i.test(k) ? false : keyHint;
        visit(v, depth + 1, nextHint);
      }
    }
  };

  visit(json && json.data !== undefined ? json.data : json, 0, null);
  return { events: [...byEventId.values()], rawCount: rawObjectCount };
}

/** Pull the ids of events the user is registered in, whatever shape the API returns. */
export function extractRegisteredIds(json, eventsById) {
  const { events, rawCount } = extractRegisteredEvents(json, eventsById);
  const ids = new Set(events.filter((e) => eventsById.has(e.eventId)).map((e) => e.eventId));
  return { ids, count: rawCount };
}

export function normalizeMembers(json) {
  /* the server wraps each person: { user: { name, email, sfId } } */
  const person = (x) => (x && x.user && typeof x.user === "object" ? { ...x, ...x.user } : x);
  const arr =
    findArray(json && (json.data ?? json), (x) => {
      const p = person(x);
      return p && (p.sfId || p.sf_id || p.sfid || p.email);
    }) || [];
  return arr
    .map(person)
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

/**
 * The caller's team for one event, leader first. Only /user/registered_events says who leads the team,
 * so /event/getMembers is just the fallback and then nobody is marked as leader.
 */
export async function getTeam(token, eventId) {
  try {
    const json = await fetchRegistered(token);
    const groups = json.groupEventData || json.data?.groupEventData || [];
    const team = groups.find((g) => Number(g?.event?.id) === Number(eventId));
    const people = (team?.GroupMembers || []).map((m) => m?.user).filter(Boolean);
    if (people.length) {
      return normalizeMembers({ data: people.map((p) => ({ ...p, isAdmin: p.id === team.leader_id })) })
        .sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin));
    }
  } catch (err) {
    if (err.status === 401) throw err;
  }
  return getMembers(token, eventId);
}

export const deregisterMembers = (token, eventId, memberToDeregister) =>
  call("/event/deregister/member", { body: { token, eventId, memberToDeregister } });

export const deregisterTeam = (token, eventId) =>
  call("/event/deregister/team", { body: { token, eventId } });
