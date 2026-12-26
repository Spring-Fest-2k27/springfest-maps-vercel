"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LoopImage } from "./LoopImage";
import { NavLantern } from "./NavLantern";
import "./navbar.css";

const LINKS: [href: string, label: string, external?: boolean][] = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/schedule", "Schedule"],
  ["/gallery", "Gallery"],
  ["/aftermovie", "Aftermovies"],
  ["/artist", "Artists"],
  ["/accommodation", "Accommodation"],
  ["/merch", "Merch"],
  ["/faq", "FAQ"],
  ["/sponsors", "Sponsors"],
  ["https://teams.springfest.in/", "Our Team", true],
];

/** The bar on every page: a silk scroll of links on wide screens, a full-screen menu on phones and tablets. */
export default function Navbar({ pathname, onHome, onBack }: { pathname: string; onHome: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isHome = pathname === "/";
  const current = LINKS.some(([href]) => href === pathname) ? pathname : null;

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

  /** The lantern follows the mouse and the keyboard, and stays put between two links. */
  const point = (e: React.SyntheticEvent) => {
    const link = (e.target as HTMLElement).closest<HTMLElement>("[data-nav]");
    if (link) setPointed(link.dataset.nav ?? null);
  };

  return (
    <header className={"topbar" + (isHome ? "" : " no-brands")}>
      <div className="topbar-left">
        {isHome ? (
          <div className="brands">
            <Link className="brand" href="/" onClick={onHome}>
              <img src="/assets/logo-springfest.webp" alt="Spring Fest" />
            </Link>
          </div>
        ) : (
          <button className="sf-route-back" type="button" onClick={onBack} aria-label="Go back">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>
            <span>Back</span>
          </button>
        )}
      </div>
      {isHome && (
        <a className="brand brand-kgp" href="https://www.iitkgp.ac.in" target="_blank" rel="noreferrer">
          <img src="/assets/logo-iitkgp.webp" alt="IIT Kharagpur" />
        </a>
      )}
      <button ref={btnRef} className="nav-toggle" type="button" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <nav
        ref={navRef}
        className={"topnav" + (open ? " open" : "")}
        id="topnav"
        aria-label="Main navigation"
        onClick={() => { setOpen(false); setPointed(null); }}
        onPointerOver={(e) => { if (e.pointerType === "mouse") point(e); }}
        onPointerLeave={() => setPointed(null)}
        onFocus={point}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPointed(null); }}
      >
        <NavLantern target={pointed ?? current} />
        <LoopImage name="scroll" className="nav-scroll-art" width={1500} height={101} />
        {LINKS.map(([href, label, external], i) => {
          const shared = { href, "data-nav": href, style: { "--i": i } as React.CSSProperties };
          return external ? (
            <a key={href} {...shared} className="nav-link" target="_blank" rel="noreferrer">{label}</a>
          ) : (
            <Link key={href} {...shared} className={"nav-link" + (pathname === href ? " active" : "")} aria-current={pathname === href ? "page" : undefined} onClick={href === "/" ? onHome : undefined}>{label}</Link>
          );
        })}
      </nav>
    </header>
  );
}
