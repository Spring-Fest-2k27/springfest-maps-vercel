
export const API_BASE = String(
  process.env.NEXT_PUBLIC_EVENT_API_BASE || "https://masterapi.springfest.in/api"
).replace(/\/$/, "");

/** value sent as `eventCity` in /event/register */
export const EVENT_CITY = process.env.NEXT_PUBLIC_EVENT_CITY || "KGP";

/** localStorage keys checked (in order) for the logged-in user's JWT */
export const TOKEN_KEYS = [process.env.NEXT_PUBLIC_EVENT_TOKEN_KEY || "token", "sf_token", "authToken", "jwt"];

/** where the "Login to register" button sends people */
export const LOGIN_URL = process.env.NEXT_PUBLIC_EVENT_LOGIN_URL || "/";

/**
 * The register API wants the full team in `teamMembers`. For solo events the docs
 * say the user must be in that array. For group events the docs' example omits the
 * token's owner, so if your backend adds the leader on its own, set this to false.
 */
export const INCLUDE_SELF_IN_TEAM = true;
