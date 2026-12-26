"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NavLantern } from "./NavLantern";
import "./navbar.css";

const LINKS: { href: string; label: string; external?: boolean }[] = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/gallery", label: "Gallery" },
  { href: "/aftermovie", label: "Aftermovies" },
  { href: "/artist", label: "Artists" },
  { href: "/accommodation", label: "Accommodation" },
  { href: "/merch", label: "Merch" },
  { href: "/faq", label: "FAQ" },
  { href: "/sponsors", label: "Sponsors" },
  { href: "https://teams.springfest.in/", label: "Our Team", external: true },
];

/** The bar on every page: names over a gold cord on wide screens, a full-screen menu (layout.tsx) on phones and tablets. */
export default function Navbar({ pathname, onHome, onBack }: { pathname: string; onHome: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isHome = pathname === "/";
  const current = LINKS.some((l) => l.href === pathname) ? pathname : null;
  const close = () => { setOpen(false); setPointed(null); };

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Node && !navRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  /** The lantern follows the mouse and the keyboard, and stays put between two names. */
  const point = (e: React.SyntheticEvent) => {
    const link = (e.target as HTMLElement).closest<HTMLElement>("[data-hang]");
    if (link) setPointed(link.dataset.hang ?? null);
  };

  return (
    <header className={"topbar" + (isHome ? "" : " no-brands")}>
      <div className="topbar-left">
        <Link className="brand brand-sf" href="/" onClick={() => { close(); onHome(); }}>
          <img src="/navbar/logo-springfest.webp" alt="Spring Fest" width={56} height={56} loading={isHome ? undefined : "lazy"} />
        </Link>
        {!isHome && (
          <button className="sf-route-back" type="button" onClick={onBack} aria-label="Go back">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>
            <span>Back</span>
          </button>
        )}
      </div>
      <a className="brand brand-kgp" href="https://www.iitkgp.ac.in" target="_blank" rel="noreferrer">
        <img src="/navbar/logo-iitkgp.webp" alt="IIT Kharagpur" width={56} height={56} loading={isHome ? undefined : "lazy"} />
      </a>
      <button ref={btnRef} className="nav-toggle" type="button" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <nav
        ref={navRef}
        className={"topnav" + (open ? " open" : "")}
        id="topnav"
        aria-label="Main navigation"
        onPointerOver={(e) => { if (e.pointerType === "mouse") point(e); }}
        onPointerLeave={() => setPointed(null)}
        onFocus={point}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPointed(null); }}
      >
        <NavLantern target={pointed ?? current} />
        {LINKS.map(({ href, label, external }, i) => {
          const shared = { href, "data-hang": href, style: { "--i": i } as React.CSSProperties };
          return external ? (
            <a key={href} {...shared} className="nav-link" target="_blank" rel="noreferrer" onClick={close}>{label}</a>
          ) : (
            <Link key={href} {...shared} className={"nav-link" + (pathname === href ? " active" : "")} aria-current={pathname === href ? "page" : undefined} onClick={() => { close(); if (href === "/") onHome(); }}>{label}</Link>
          );
        })}
      </nav>
    </header>
  );
}
