export const API_BASE = String(process.env.NEXT_PUBLIC_EVENT_API_BASE || "https://masterapi.springfest.in/api").replace(/\/$/, "");
export const EVENT_CITY = process.env.NEXT_PUBLIC_EVENT_CITY || "KGP";
export const TOKEN_KEYS = [process.env.NEXT_PUBLIC_EVENT_TOKEN_KEY || "sf_session", "token", "sf_token", "authToken", "jwt"];
export const LOGIN_URL = process.env.NEXT_PUBLIC_EVENT_LOGIN_URL || "/?login=1";
export const INCLUDE_SELF_IN_TEAM = true;
