/**
 * True when the server refused the login token. It should answer { code: -5 }, but it tries to send that
 * with status 204, which cannot carry a body, so what arrives today is { code: -1 } naming that status.
 */
export function tokenRejected(status: number, json: unknown): boolean {
  if (status === 401 || status === 403) return true;
  const { code, error } = (json && typeof json === "object" ? json : {}) as { code?: unknown; error?: { msg?: unknown } };
  return Number(code) === -5 || (Number(code) === -1 && String(error?.msg ?? "").includes("status code 204"));
}

export const SESSION_EXPIRED = "Your session has expired. Please sign in again.";
