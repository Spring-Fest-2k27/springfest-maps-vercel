import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { extractRegisteredIds, fetchGenres, fetchRegistered } from "../../events/api";
import { participationLabel } from "../../events/genres";
import RegisterPanel from "../../events/RegisterPanel";
import { type DashSession, signOut } from "../session";
import { LoadError } from "./Panel";

type FestEvent = { id: number; name: string; genre?: string; event_status?: boolean; min_participation?: number; max_participation?: number };
type Genre = { genre: string; events: FestEvent[] };
type State = { status: "loading" } | { status: "error"; error: string } | { status: "ready"; events: FestEvent[] };

export default function RegisteredEvents({ session }: { session: DashSession }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [genres, registered] = await Promise.all([
        fetchGenres() as Promise<Genre[]>,
        // the API answers "no events found" as an error, which is just an empty list here
        fetchRegistered(session.token).catch((err: Error) => {
          if (/no\s+(events?|registrations?)|not\s+registered/i.test(err.message)) return { data: [] };
          throw err;
        }),
      ]);
      const byId = new Map<number, FestEvent>();
      genres.forEach((g) => g.events.forEach((e) => byId.set(Number(e.id), { ...e, genre: e.genre || g.genre })));
      const { ids, count } = extractRegisteredIds(registered, byId) as { ids: Set<number>; count: number };
      if (!ids.size && count > 0) throw new Error("Your registrations could not be read right now.");
      setState({ status: "ready", events: [...ids].map((id) => byId.get(id)!) });
    } catch (err) {
      setState({ status: "error", error: err instanceof Error ? err.message : "Could not load your events." });
    }
  }, [session.token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request resolves
    void load();
  }, [load]);

  if (state.status === "loading") return <p className="dsh-note">Loading your events…</p>;
  if (state.status === "error") return <LoadError message={state.error} onRetry={() => { setState({ status: "loading" }); void load(); }} />;
  if (!state.events.length) {
    return (
      <div className="dsh-empty">
        <p>You haven’t registered for any events yet.</p>
        <Link className="btn primary" href="/events">Explore events</Link>
      </div>
    );
  }

  return (
    <>
      <ul className="dsh-list">
        {state.events.map((ev) => {
          const open = openId === ev.id;
          return (
            <li key={ev.id}>
              <button type="button" className="dsh-event" aria-expanded={open} onClick={() => setOpenId(open ? null : ev.id)}>
                <span><b>{ev.name.trim()}</b><small>{[ev.genre, participationLabel(ev)].filter(Boolean).join(" · ")}</small></span>
                <span className="dsh-manage">{open ? "Close" : "Manage"}</span>
              </button>
              {open && (
                <RegisterPanel
                  ev={ev}
                  session={session}
                  registered
                  onRegistered={() => {}}
                  onUnregistered={(id: number) => {
                    setOpenId(null);
                    setState((s) => (s.status === "ready" ? { ...s, events: s.events.filter((e) => e.id !== id) } : s));
                  }}
                  onLogin={() => signOut(true)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <Link className="btn ghost" href="/events">Register for more events</Link>
    </>
  );
}
