"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import LiquidCard from "../components/scene/LiquidCard";
import LivingScene from "../components/scene/LivingScene";
import Ideas from "./components/Ideas";
import Identity from "./components/Identity";
import { Panel } from "./components/Panel";
import Profile from "./components/Profile";
import RegisteredEvents from "./components/RegisteredEvents";
import ReportIssue from "./components/ReportIssue";
import { Sheet } from "../components/Sheet";
import { type DashSession, isSigningOut, signOut, useDashSession } from "./session";
import { toast } from "../toast";
import { CAULDRON, CAULDRON_TALL } from "./scene";

const CARDS = [
  { id: "events", label: "Registered Events", art: "/dashboard/lantern-10.webp", href: "#events" },
  { id: "profile", label: "Profile", art: "/dashboard/lantern-2.webp", href: "#profile" },
  { id: "report", label: "Report Issue", art: "/dashboard/lantern-1.webp", href: "#report" },
  { id: "accommodation", label: "Accommodation", art: "/dashboard/lantern-9.webp", href: "/accommodation" },
  { id: "ideas", label: "Share an Idea", art: "/dashboard/lantern-6.webp", href: "#ideas" },
];

const SECTIONS: Record<string, React.ComponentType<{ session: DashSession }>> = {
  events: RegisteredEvents,
  profile: Profile,
  report: ReportIssue,
  ideas: Ideas,
};

/* the open section lives in the URL hash, so the phone's back button closes it */
const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");

export default function DashboardClient() {
  const router = useRouter();
  const session = useDashSession();
  const hash = useHash();
  const [leaving, setLeaving] = useState(false);
  const logoutBtn = useRef<HTMLButtonElement>(null);
  const stay = () => { setLeaving(false); requestAnimationFrame(() => logoutBtn.current?.focus({ preventScroll: true })); };
  const signedIn = session && !session.expired;
  const item = CARDS.find((l) => l.id === hash);
  const Section = signedIn ? SECTIONS[hash] : undefined;

  useEffect(() => { window.scrollTo(0, 0); }, [hash]);

  // signed-in visitors only
  useEffect(() => {
    if (session === undefined || isSigningOut()) return;
    if (session === null) {
      toast("Please sign in to open your dashboard.", "info");
      router.replace("/");
    } else if (session.expired) signOut(true);
  }, [session, router]);

  return (
    <div className="sf-dashboard">
      <LivingScene
        src="/scenes/cauldron.webp" width={1668} height={943} motion={CAULDRON} focus={0.05} from={0.8}
        tall={{ src: "/scenes/cauldron-tall.webp", width: 941, height: 1672, motion: CAULDRON_TALL, focus: 0.7, from: 0 }}
      />
      <div className="dsh-bar">
        {Section ? <a className="dsh-back" href="#"><Arrow />Dashboard</a> : <Link className="dsh-back" href="/"><Arrow />Home</Link>}
        {signedIn && <button ref={logoutBtn} type="button" className="btn dsh-logout" aria-haspopup="dialog" onClick={() => setLeaving(true)}>Logout</button>}
      </div>
      {signedIn && leaving && (
        <Sheet title="Log out?" onClose={stay}>
          <p>You’ll need to sign in again to see your events, payments and reports.</p>
          <div className="dsh-choice">
            <button type="button" className="btn" onClick={stay}>Stay signed in</button>
            <button type="button" className="btn danger" onClick={() => signOut()}>Log out</button>
          </div>
        </Sheet>
      )}

      {signedIn && (
        <div className={"dsh-stage" + (Section ? " is-open" : "")}>
          <Identity user={session.user} />
          {Section && item ? (
            <Panel key={hash} title={item.label} art={item.art}><Section session={session} /></Panel>
          ) : (
            <nav aria-label="Dashboard">
              <ul className="dsh-cards">
                {CARDS.map((c, i) => (
                  <li key={c.id}>
                    <LiquidCard tone="gold" label={c.label} href={c.href} index={i} icon={<img src={c.art} alt="" />} />
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>;
}
