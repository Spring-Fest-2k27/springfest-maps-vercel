import { SESSION_EXPIRED, tokenRejected } from "../tokenRejected";

export const API_BASE = String(
  process.env.NEXT_PUBLIC_ACCO_API_BASE ||
    process.env.NEXT_PUBLIC_EVENT_API_BASE ||
    "https://masterapi.springfest.in/api"
).replace(/\/$/, "");

const TOKEN_KEYS = [
  process.env.NEXT_PUBLIC_EVENT_TOKEN_KEY || "sf_session",
  "token",
  "sf_token",
  "authToken",
  "jwt",
];

export type AccoUser = {
  id?: number;
  sfId?: string;
  name?: string;
  email?: string;
  payment_status?: boolean | number | string;
};

export type AccoSession = {
  token: string;
  expired: boolean;
  user: AccoUser;
};

export type ContingentMember = {
  id: number;
  sfId: string;
  name: string;
  email: string;
  paymentStatus: boolean;
};

export type ContingentData = {
  id: string;
  contingent_name: string;
  contingent_payment_status: boolean;
  updatedMembersInfo: ContingentMember[];
  leaderId: number;
  code: string;
};

export type ApiEnvelope<T = unknown> = {
  code?: number | string;
  message?: string;
  data?: T;
  hallAlloted?: string;
  user?: { id?: number; name?: string; sfId?: string };
  url?: string;
  paymentUrl?: string;
  payment_url?: string;
  redirectUrl?: string;
  redirect_url?: string;
};

export type MembersResult =
  | { status: "member"; contingent: ContingentData; message: string }
  | { status: "none"; message: string }
  | { status: "error"; message: string; expired?: boolean };

export type HallResult =
  | { status: "alloted"; hall: string; message: string }
  | { status: "none"; message: string }
  | { status: "error"; message: string; expired?: boolean };

export type PaymentType = "Individual" | "Contingent";

export type PaymentPayload = {
  check_in: string;
  check_out: string;
  emergency_number: string;
  type_of_acco: "Common";
  type_of_payment: PaymentType;
};

export type RazorpayOrderData = {
  orderId?: string;
  amount?: number;
  currency?: string;
  key?: string;
  name?: string;
  description?: string;
};

export type RazorpaySuccessResponse = {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
};

export type InitiatePaymentResult = {
  message: string;
  paymentUrl: string | null;
  razorpayOrder: RazorpayOrderData | null;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export class AccoApiError extends Error {
  code?: number | string;
  status?: number;
  constructor(message: string, code?: number | string, status?: number) {
    super(message);
    this.name = "AccoApiError";
    this.code = code;
    this.status = status;
  }
}

export function isPaidStatus(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "paid" || normalized === "completed" || normalized === "success";
  }
  return false;
}

function toNumericId(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value.trim());
  return undefined;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function cleanToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/^Bearer\s+/i, "").replace(/^"|"$/g, "");
  return trimmed.split(".").length === 3 ? trimmed : null;
}

export function readStoredSession(): AccoSession | null {
  if (typeof window === "undefined") return null;
  let storage: Storage;
  try {
    storage = window.localStorage;
  } catch {
    return null;
  }

  for (const key of TOKEN_KEYS) {
    let raw: string | null = null;
    try {
      raw = storage.getItem(key);
    } catch {
      return null;
    }
    if (!raw) continue;

    let token: string | null = null;
    let storedUser: Record<string, unknown> = {};

    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "string") {
        token = cleanToken(parsed);
      } else if (parsed && typeof parsed === "object") {
        const obj = parsed as Record<string, unknown>;
        token =
          cleanToken(obj.token) ||
          cleanToken(obj.jwt) ||
          cleanToken(obj.accessToken);
        if (obj.user && typeof obj.user === "object") {
          storedUser = obj.user as Record<string, unknown>;
        }
      }
    } catch {
      token = cleanToken(raw);
    }

    if (!token) continue;

    const jwt = decodeJwtPayload(token) || {};
    const exp = typeof jwt.exp === "number" ? jwt.exp : undefined;
    const expired = exp !== undefined && exp * 1000 < Date.now();

    const user: AccoUser = {
      id:
        toNumericId(storedUser.id) ??
        toNumericId(jwt.id) ??
        toNumericId(jwt.userId) ??
        toNumericId(jwt.user_id) ??
        toNumericId(jwt.sub),
      sfId:
        typeof storedUser.sfId === "string"
          ? storedUser.sfId
          : typeof storedUser.sf_id === "string"
            ? storedUser.sf_id
            : typeof jwt.sfId === "string"
              ? jwt.sfId
              : typeof jwt.sf_id === "string"
                ? jwt.sf_id
                : undefined,
      name:
        typeof storedUser.name === "string"
          ? storedUser.name
          : typeof jwt.name === "string"
            ? jwt.name
            : undefined,
      email:
        typeof storedUser.email === "string"
          ? storedUser.email
          : typeof jwt.email === "string"
            ? jwt.email
            : undefined,
      payment_status:
        storedUser.payment_status !== undefined
          ? (storedUser.payment_status as boolean | number | string)
          : storedUser.paymentStatus !== undefined
            ? (storedUser.paymentStatus as boolean | number | string)
            : undefined,
    };

    return { token, expired, user };
  }

  return null;
}

export function findCurrentMember(
  contingent: ContingentData,
  user: AccoUser
): ContingentMember | undefined {
  const members = contingent.updatedMembersInfo;
  if (user.id !== undefined) {
    const byId = members.find((m) => m.id === user.id);
    if (byId) return byId;
  }
  if (user.sfId) {
    const target = user.sfId.trim().toLowerCase();
    const bySfId = members.find((m) => m.sfId.trim().toLowerCase() === target);
    if (bySfId) return bySfId;
  }
  if (user.email) {
    const target = user.email.trim().toLowerCase();
    const byEmail = members.find((m) => m.email.trim().toLowerCase() === target);
    if (byEmail) return byEmail;
  }
  return undefined;
}

export function isContingentLeader(
  contingent: ContingentData,
  user: AccoUser
): boolean {
  if (user.id !== undefined) {
    return user.id === contingent.leaderId;
  }
  const member = findCurrentMember(contingent, user);
  return member !== undefined && member.id === contingent.leaderId;
}

async function requestJson<T = unknown>(
  path: string,
  options: { method?: "GET" | "POST"; body?: Record<string, unknown>; signal?: AbortSignal } = {}
): Promise<{ res: Response; json: ApiEnvelope<T> | null }> {
  const { method = "POST", body, signal } = options;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new AccoApiError("Unable to reach the server. Please check your connection and try again.");
  }

  let json: ApiEnvelope<T> | null = null;
  try {
    json = (await res.json()) as ApiEnvelope<T>;
  } catch {
    json = null;
  }
  return { res, json };
}

function getMessage(json: ApiEnvelope | null, status: number, fallback: string): string {
  if (tokenRejected(status, json)) return SESSION_EXPIRED;
  if (json && typeof json.message === "string" && json.message.trim()) {
    return json.message.trim();
  }
  return fallback;
}

function normalizeMember(raw: unknown): ContingentMember | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const id = toNumericId(obj.id);
  const sfId = typeof obj.sfId === "string" ? obj.sfId : typeof obj.sf_id === "string" ? obj.sf_id : "";
  const name = typeof obj.name === "string" ? obj.name : "";
  const email = typeof obj.email === "string" ? obj.email : "";
  if (id === undefined && !sfId && !email) return null;
  return {
    id: id ?? -1,
    sfId,
    name: name || sfId || email,
    email,
    paymentStatus: isPaidStatus(obj.paymentStatus ?? obj.payment_status),
  };
}

function normalizeContingent(raw: unknown): ContingentData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const rawId = obj.id ?? obj.contingent_id;
  const id = typeof rawId === "string" ? rawId.trim() : typeof rawId === "number" ? String(rawId) : "";
  if (!id) return null;
  const rawMembers = Array.isArray(obj.updatedMembersInfo) ? obj.updatedMembersInfo : [];
  const members = rawMembers
    .map(normalizeMember)
    .filter((m): m is ContingentMember => m !== null);
  return {
    id,
    contingent_name: typeof obj.contingent_name === "string" ? obj.contingent_name : id,
    contingent_payment_status: isPaidStatus(obj.contingent_payment_status),
    updatedMembersInfo: members,
    leaderId: toNumericId(obj.leaderId ?? obj.leader_id) ?? -1,
    code: typeof obj.code === "string" ? obj.code : typeof obj.contingent_code === "string" ? obj.contingent_code : "",
  };
}

/** API 1 (ContingentAPIs.md): POST /contingent/getMembers */
export async function getContingentMembers(
  token: string,
  signal?: AbortSignal
): Promise<MembersResult> {
  try {
    const { res, json } = await requestJson<Record<string, unknown>>("/contingent/getMembers", {
      body: { token },
      signal,
    });
    const code = json?.code !== undefined ? Number(json.code) : undefined;

    if (code === 2) {
      const hasMembers =
        Boolean(json?.data) &&
        Array.isArray((json?.data as Record<string, unknown>).updatedMembersInfo) &&
        ((json?.data as Record<string, unknown>).updatedMembersInfo as unknown[]).length > 0;
      if (!hasMembers) {
        return {
          status: "none",
          message: getMessage(json, res.status, "You are not part of any contingent."),
        };
      }
    }

    if (res.ok && code === 0) {
      if (!json?.data) {
        return {
          status: "none",
          message: getMessage(json, res.status, "You are not part of any contingent."),
        };
      }
      const contingent = normalizeContingent(json.data);
      if (contingent) {
        return {
          status: "member",
          contingent,
          message: getMessage(json, res.status, "Members of the contingent"),
        };
      }
    }

    return {
      status: "error",
      message: getMessage(json, res.status, `Could not check contingent membership (${res.status}).`),
      expired: tokenRejected(res.status, json),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not check contingent membership.",
    };
  }
}

/** API 2 (ContingentAPIs.md): POST /contingent/join (verifies API 1 returns code 2 & empty members first) */
export async function joinContingent(
  token: string,
  contingentId: string,
  contingentCode: string
): Promise<{ message: string; contingentId: string }> {
  const check = await getContingentMembers(token);
  if (check.status === "member") {
    throw new AccoApiError("You are already part of a contingent.", 0);
  }
  if (check.status === "error") {
    throw new AccoApiError(check.message);
  }

  const { res, json } = await requestJson<{ contingent_id?: string }>("/contingent/join", {
    body: {
      token,
      contingent_id: contingentId.trim(),
      contingent_code: contingentCode.trim(),
    },
  });
  const code = json?.code !== undefined ? Number(json.code) : undefined;
  if (!res.ok || code !== 0) {
    throw new AccoApiError(
      getMessage(json, res.status, `Could not join contingent (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return {
    message: getMessage(json, res.status, "You successfully joined the contingent."),
    contingentId: json?.data?.contingent_id || contingentId.trim(),
  };
}

/** API 3 (ContingentAPIs.md): POST /contingent */
export async function createContingent(
  token: string,
  contingentName: string
): Promise<{ message: string; contingentId: string }> {
  const { res, json } = await requestJson<{ contingent_id?: string }>("/contingent", {
    body: {
      token,
      contingent_name: contingentName.trim(),
    },
  });
  const code = json?.code !== undefined ? Number(json.code) : undefined;
  if (!res.ok || code !== 0) {
    throw new AccoApiError(
      getMessage(json, res.status, `Could not create contingent (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return {
    message: getMessage(json, res.status, "Contingent created successfully."),
    contingentId: json?.data?.contingent_id || "",
  };
}

/** API 4 (ContingentAPIs.md): POST /contingent/leave */
export async function leaveContingent(token: string): Promise<{ code: number; message: string }> {
  const { res, json } = await requestJson("/contingent/leave", {
    body: { token },
  });
  const code = json?.code !== undefined ? Number(json.code) : -1;
  if (code === 2) {
    return {
      code: 2,
      message: getMessage(json, res.status, "You are not part of any contingent."),
    };
  }
  if (!res.ok || code !== 0) {
    throw new AccoApiError(
      getMessage(json, res.status, `Could not leave contingent (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return {
    code: 0,
    message: getMessage(json, res.status, "Successfully left the contingent."),
  };
}

/** API 5 (ContingentAPIs.md): POST /contingent/add */
export async function addContingentMembers(
  token: string,
  members: Array<{ sfId: string; email: string }>
): Promise<{ message: string; count: number }> {
  const { res, json } = await requestJson<{ count?: number }>("/contingent/add", {
    body: {
      token,
      members: members.map((m) => ({
        sfId: m.sfId.trim(),
        email: m.email.trim(),
      })),
    },
  });
  const code = json?.code !== undefined ? Number(json.code) : undefined;
  if (!res.ok || code !== 0) {
    throw new AccoApiError(
      getMessage(json, res.status, `Could not add members (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return {
    message: getMessage(json, res.status, "Successfully added all the members to the contingent."),
    count: typeof json?.data?.count === "number" ? json.data.count : members.length,
  };
}

/** API 2 (Acco_and_Payment.md): POST /user/getUserHall */
export async function getUserHall(
  token: string,
  signal?: AbortSignal
): Promise<HallResult> {
  try {
    const { res, json } = await requestJson("/user/getUserHall", {
      body: { token },
      signal,
    });
    const code = json?.code !== undefined ? Number(json.code) : undefined;
    // The server sends the words "No Hall Alloted" in place of a hall name when none is set.
    if (res.ok && code === 0 && /^no hall/i.test(json?.hallAlloted?.trim() || "no hall")) {
      return { status: "none", message: "Not allotted yet" };
    }
    if (res.ok && code === 0 && json?.hallAlloted) {
      return {
        status: "alloted",
        hall: json.hallAlloted.trim(),
        message: getMessage(json, res.status, "User Hall Allocation"),
      };
    }
    if (code === 1) {
      return {
        status: "none",
        message: getMessage(json, res.status, "Hall Not Alloted"),
      };
    }
    return {
      status: "error",
      message: getMessage(json, res.status, `Could not fetch hall allocation (${res.status}).`),
      expired: tokenRejected(res.status, json),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not fetch hall allocation.",
    };
  }
}

export type PaidResult = { status: "paid" | "unpaid" } | { status: "error"; expired: boolean };

/** Whether the server has this person down as paid, on their own or through a contingent. */
export async function getPaidStatus(token: string): Promise<PaidResult> {
  try {
    const { res, json } = await requestJson<{ payment_status?: unknown }>("/user/getUser", { body: { token } });
    if (res.ok && Number(json?.code) === 0 && json?.data) {
      return { status: isPaidStatus(json.data.payment_status) ? "paid" : "unpaid" };
    }
    return { status: "error", expired: tokenRejected(res.status, json) };
  } catch {
    return { status: "error", expired: false };
  }
}

export function extractSafePaymentUrl(json: ApiEnvelope | null): string | null {
  if (!json) return null;
  const dataObj =
    json.data && typeof json.data === "object"
      ? (json.data as Record<string, unknown>)
      : null;
  const candidates = [
    dataObj?.paymentUrl,
    dataObj?.payment_url,
    dataObj?.redirectUrl,
    dataObj?.redirect_url,
    dataObj?.url,
    json.paymentUrl,
    json.payment_url,
    json.redirectUrl,
    json.redirect_url,
    json.url,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      continue;
    }
  }
  return null;
}

export function extractRazorpayOrder(json: ApiEnvelope | null): RazorpayOrderData | null {
  if (!json) return null;
  const root = json as Record<string, unknown>;
  const dataObj =
    json.data && typeof json.data === "object"
      ? (json.data as Record<string, unknown>)
      : null;
  const nestedOrder =
    dataObj?.order && typeof dataObj.order === "object"
      ? (dataObj.order as Record<string, unknown>)
      : root.order && typeof root.order === "object"
        ? (root.order as Record<string, unknown>)
        : null;

  const pickString = (...vals: unknown[]): string | undefined => {
    for (const v of vals) {
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return undefined;
  };

  const pickNumber = (...vals: unknown[]): number | undefined => {
    for (const v of vals) {
      if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
      if (typeof v === "string" && /^\d+(\.\d+)?$/.test(v.trim())) {
        const n = Number(v.trim());
        if (Number.isFinite(n) && n > 0) return n;
      }
    }
    return undefined;
  };

  const rawId = pickString(
    dataObj?.razorpay_order_id,
    dataObj?.order_id,
    dataObj?.orderId,
    nestedOrder?.id,
    root.razorpay_order_id,
    root.order_id,
    root.orderId
  );
  const fallbackDataId =
    typeof dataObj?.id === "string" && dataObj.id.startsWith("order_")
      ? dataObj.id
      : undefined;
  const orderId = rawId || fallbackDataId;

  const amount = pickNumber(
    dataObj?.amount,
    nestedOrder?.amount,
    root.amount
  );
  const currency = pickString(
    dataObj?.currency,
    nestedOrder?.currency,
    root.currency
  );
  const key = pickString(
    dataObj?.key,
    dataObj?.key_id,
    dataObj?.keyId,
    dataObj?.razorpay_key,
    root.key,
    root.key_id,
    root.keyId,
    root.razorpay_key
  );
  const name = pickString(dataObj?.name, root.name);
  const description = pickString(dataObj?.description, root.description);

  if (!orderId && amount === undefined && !key) return null;
  return { orderId, amount, currency, key, name, description };
}

/** API 3 (Acco_and_Payment.md): POST /payment/initiate */
export async function initiatePayment(
  token: string,
  payload: PaymentPayload
): Promise<InitiatePaymentResult> {
  const { res, json } = await requestJson<Record<string, unknown>>("/payment/initiate", {
    body: {
      token,
      check_in: payload.check_in,
      check_out: payload.check_out,
      emergency_number: payload.emergency_number,
      type_of_acco: payload.type_of_acco,
      type_of_payment: payload.type_of_payment,
    },
  });
  const code = json?.code !== undefined ? Number(json.code) : undefined;
  const okCode = code === undefined || code === 0 || code === 200;
  if (!res.ok || !okCode) {
    throw new AccoApiError(
      getMessage(json, res.status, `Could not initiate payment (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return {
    message: getMessage(json, res.status, "Payment initiated successfully."),
    paymentUrl: extractSafePaymentUrl(json),
    razorpayOrder: extractRazorpayOrder(json),
  };
}

/** Optional verification hook if NEXT_PUBLIC_RAZORPAY_VERIFY_URL is configured. */
export async function verifyPayment(
  token: string,
  response: RazorpaySuccessResponse
): Promise<string | null> {
  const verifyUrl = process.env.NEXT_PUBLIC_RAZORPAY_VERIFY_URL;
  if (!verifyUrl) return null;

  const res = await fetch(verifyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_order_id: response.razorpay_order_id,
      razorpay_signature: response.razorpay_signature,
    }),
  });

  let json: ApiEnvelope | null = null;
  try {
    json = (await res.json()) as ApiEnvelope;
  } catch {
    json = null;
  }

  const code = json?.code !== undefined ? Number(json.code) : undefined;
  const okCode = code === undefined || code === 0 || code === 200;
  if (!res.ok || !okCode) {
    throw new AccoApiError(
      getMessage(json, res.status, `Payment verification failed (${res.status}).`),
      json?.code,
      res.status
    );
  }
  return getMessage(json, res.status, "Payment verified successfully.");
}

function normalizeFaqItem(raw: unknown): FaqItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const q = obj.ques ?? obj.question ?? obj.q ?? obj.title ?? obj.heading;
  const a = obj.ans ?? obj.answer ?? obj.a ?? obj.content ?? obj.description ?? obj.body;
  if (typeof q === "string" && q.trim() && typeof a === "string" && a.trim()) {
    return { question: q.trim(), answer: a.trim() };
  }
  return null;
}

/** Faq.md: GET /faq */
export async function fetchFaqs(signal?: AbortSignal): Promise<FaqItem[]> {
  const { res, json } = await requestJson("/faq", { method: "GET", signal });
  if (!res.ok || !json) return [];

  let list: unknown[] = [];
  if (Array.isArray(json)) {
    list = json;
  } else if (Array.isArray(json.data)) {
    list = json.data;
  } else if (json.data && typeof json.data === "object") {
    const nested = json.data as Record<string, unknown>;
    if (Array.isArray(nested.faqs)) list = nested.faqs;
    else if (Array.isArray(nested.data)) list = nested.data;
  }

  return list
    .map(normalizeFaqItem)
    .filter((item): item is FaqItem => item !== null);
}
