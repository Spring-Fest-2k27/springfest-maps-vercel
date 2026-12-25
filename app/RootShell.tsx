"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HomeShellProvider, type View } from "./home-shell-context";
import Toaster from "./Toaster";

const links: [string, string, boolean?][] = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/schedule", "Schedule"],
  ["/gallery", "Gallery"],
  ["/aftermovie", "Aftermovies"],
  ["/artist", "Artists"],
  ["/accommodation", "Accommodation"],
  ["/merch", "Merch"],
  ["/faq", "FAQ"],
  ["https://sponsors.springfest.in/", "Sponsors", true],
  ["https://teams.springfest.in/", "Our Team", true],
];

/* ======================= TOP BAR ======================= */
function Topbar({ pathname, onHome, onBack }: { pathname: string; onHome: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isHome = pathname === "/";

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!open) return;
      if (e.target instanceof Node && navRef.current && !navRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const backButton = (
    <button className="sf-route-back" type="button" onClick={onBack} aria-label="Go back">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>
      <span>Back</span>
    </button>
  );

  return (
    <header className={"topbar" + (isHome ? "" : " no-brands")}>
      <div className="topbar-left">
        {isHome ? (
          <>
            <div className="brands">
              <Link className="brand" href="/" onClick={onHome}>
                <img src="/assets/logo-springfest.webp" alt="Spring Fest" />
              </Link>
              <a className="brand" href="https://www.iitkgp.ac.in" target="_blank" rel="noreferrer">
                <img src="/assets/logo-iitkgp.webp" alt="IIT Kharagpur" />
              </a>
            </div>
            {backButton}
          </>
        ) : (
          backButton
        )}
      </div>
      <button ref={btnRef} className="nav-toggle" type="button" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <nav ref={navRef} className={"topnav" + (open ? " open" : "")} id="topnav" aria-label="Main navigation" onClick={() => setOpen(false)}>
        {links.map(([href, label, external], i) => external ? (
          <a key={href} href={href} style={{ "--i": i } as React.CSSProperties} className="nav-link" target="_blank" rel="noreferrer">{label}</a>
        ) : (
          <Link key={href} href={href} style={{ "--i": i } as React.CSSProperties} className={"nav-link" + (pathname === href ? " active" : "")} onClick={href === "/" ? onHome : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}

/**
 * Measures the part of the screen a page can really use, for --app-h. Phone browsers with a bottom
 * toolbar can report the height as if their bars were hidden, so the smallest measurement wins.
 */
function useVisibleHeight() {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const measure = () => {
      const heights = [window.innerHeight, root.clientHeight];
      // the on-screen keyboard also shrinks this one, and pages should not squash while typing
      if (vv && !document.activeElement?.matches("input, textarea, select")) heights.push(vv.height * vv.scale);
      root.style.setProperty("--seen-h", `${Math.floor(Math.min(...heights))}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    vv?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      vv?.removeEventListener("resize", measure);
    };
  }, []);
}

export default function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [view, setView] = useState<View>("home"); // home | signin | signup | account
  const [notice, setNotice] = useState("");
  const isHome = pathname === "/";
  useVisibleHeight();

  const go = useCallback((v: View, msg = "") => {
    setNotice(msg);
    setView(v);
  }, []);

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else if (pathname !== "/") {
      router.push("/");
    }
  }, [pathname, router]);

  useEffect(() => {
    if (pathname === "/" && new URLSearchParams(window.location.search).get("login") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(""); setView("signin");
      window.history.replaceState({}, "", "/");
    }
  }, [pathname]);

  const shellValue = useMemo(() => ({ view, notice, go }), [view, notice, go]);
  const mode = !isHome ? "page" : view === "home" ? "home" : "auth";

  return (
    <HomeShellProvider value={shellValue}>
      <div className={"sf-shell sf-" + mode + (pathname === "/maps" ? " sf-maps-route" : pathname === "/events" ? " sf-events-route" : pathname === "/dashboard" ? " sf-dashboard-route" : pathname === "/schedule" ? " sf-schedule-route" : pathname === "/aftermovie" ? " sf-aftermovie-route" : pathname === "/faq" ? " sf-faq-route" : pathname === "/accommodation" ? " sf-accommodation-route" : pathname === "/artist" ? " sf-artist-route" : pathname === "/merch" ? " sf-merch-route" : "")}>
        {mode !== "auth" && <Topbar pathname={pathname} onHome={() => go("home")} onBack={handleBack} />}
        <main className={isHome ? "sf-home-content" : "sf-content"}>{children}</main>
        <Toaster />
      </div>
    </HomeShellProvider>
  );
}

