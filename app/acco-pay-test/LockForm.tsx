"use client";

import { useActionState } from "react";
import { unlock } from "./actions";

export default function LockForm() {
  const [error, action, busy] = useActionState(unlock, "");
  return (
    <form action={action} className="apt-lock">
      <h1>Private page</h1>
      <label htmlFor="apt-password">Password</label>
      <input id="apt-password" name="password" type="password" autoComplete="off" required aria-invalid={!!error} aria-describedby="apt-error" />
      <p id="apt-error" role="alert">{error}</p>
      <button type="submit" className="acc-btn acc-btn-primary" disabled={busy}>{busy ? "Checking…" : "Open"}</button>
    </form>
  );
}
