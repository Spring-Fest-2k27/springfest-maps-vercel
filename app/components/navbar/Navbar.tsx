"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NavLantern } from "./NavLantern";
import "./navbar.css";

type Item = { href: string; label: string; external?: boolean };
type Entry = Item | { label: string; items: Item[] };

const ENTRIES: Entry[] = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/artist", label: "Artists" },
  { label: "Media", items: [{ href: "/gallery", label: "Gallery" }, { href: "/aftermovie", label: "Aftermovies" }] },
  { label: "Visit", items: [{ href: "/accommodation", label: "Accommodation" }, { href: "/faq", label: "FAQ" }] },
  { label: "More", items: [{ href: "/merch", label: "Merch" }, { href: "/sponsors", label: "Sponsors" }, { href: "https://teams.springfest.in/", label: "Our Team", external: true }] },
];
const ORDER = ENTRIES.flatMap((e) => ("items" in e ? e.items : [e]));

/**
 * The bar on every page. Wide screens show seven names over a gold cord, three of which open a small hanging
 * board. Phones and tablets show every page at once in a full-screen menu, styled in layout.tsx.
 */
export default function Navbar({ pathname, onHome, onBack }: { pathname: string; onHome: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const [board, setBoard] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const leaving = useRef(0);
  const isHome = pathname === "/";
  const current = ENTRIES.find((e) => ("items" in e ? e.items.some((i) => i.href === pathname) : e.href === pathname))?.label ?? null;

  const closeAll = () => { window.clearTimeout(leaving.current); setOpen(false); setBoard(null); setPointed(null); };

  useEffect(() => {
    if (!open && !board) return;
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !navRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) { setOpen(false); setBoard(null); setPointed(null); }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const button = board && navRef.current?.querySelector<HTMLElement>(`button[data-hang="${board}"]`);
      if (button && button.parentElement?.contains(document.activeElement)) button.focus();
      setOpen(false);
      setBoard(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, board]);
  useEffect(() => () => window.clearTimeout(leaving.current), []);

  /** The lantern follows the mouse and the keyboard, and stays put between two names. */
  const nameOf = (target: EventTarget) => {
    const el = (target as HTMLElement).closest<HTMLElement>(".nav-group, [data-hang]");
    return el?.dataset.group ?? el?.dataset.hang ?? null;
  };
  const isGroup = (name: string) => ENTRIES.some((e) => "items" in e && e.label === name);

  const link = ({ href, label, external }: Item, hang?: string) => {
    const shared = { href, "data-hang": hang, style: { "--i": ORDER.findIndex((i) => i.href === href) } as React.CSSProperties };
    return external ? (
      <a key={href} {...shared} className="nav-link" target="_blank" rel="noreferrer" onClick={closeAll}>{label}</a>
    ) : (
      <Link key={href} {...shared} className={"nav-link" + (pathname === href ? " active" : "")} aria-current={pathname === href ? "page" : undefined} onClick={() => { closeAll(); if (href === "/") onHome(); }}>{label}</Link>
    );
  };

  return (
    <header className={"topbar" + (isHome ? "" : " no-brands")}>
      <div className="topbar-left">
        <Link className="brand brand-sf" href="/" onClick={() => { closeAll(); onHome(); }}>
          <img src="/assets/logo-springfest.webp" alt="Spring Fest" width={56} height={56} loading={isHome ? undefined : "lazy"} />
        </Link>
        {!isHome && (
          <button className="sf-route-back" type="button" onClick={onBack} aria-label="Go back">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>
            <span>Back</span>
          </button>
        )}
      </div>
      <a className="brand brand-kgp" href="https://www.iitkgp.ac.in" target="_blank" rel="noreferrer">
        <img src="/assets/logo-iitkgp.webp" alt="IIT Kharagpur" width={56} height={56} loading={isHome ? undefined : "lazy"} />
      </a>
      <button ref={btnRef} className="nav-toggle" type="button" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} aria-controls="topnav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24"><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>
      </button>
      <nav
        ref={navRef}
        className={"topnav" + (open ? " open" : "")}
        id="topnav"
        aria-label="Main navigation"
        onPointerOver={(e) => {
          const name = nameOf(e.target);
          if (e.pointerType !== "mouse" || !name) return;
          window.clearTimeout(leaving.current);
          setPointed(name);
          setBoard(isGroup(name) ? name : null);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          window.clearTimeout(leaving.current);
          leaving.current = window.setTimeout(() => { setPointed(null); setBoard(null); }, 220);
        }}
        onFocus={(e) => {
          const name = nameOf(e.target);
          if (!name || !e.target.matches(":focus-visible")) return;
          setPointed(name);
          setBoard((b) => (b === name ? b : null));
        }}
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) { setPointed(null); setBoard(null); } }}
      >
        <NavLantern target={board ?? pointed ?? current} />
        {ENTRIES.map((entry) => {
          if (!("items" in entry)) return link(entry, entry.label);
          const { label, items } = entry;
          const shown = board === label;
          return (
            <div key={label} className={"nav-group" + (shown ? " shown" : "")} data-group={label}>
              <button
                type="button"
                className={"nav-name" + (current === label ? " active" : "")}
                data-hang={label}
                aria-expanded={shown}
                aria-controls={`nav-${label}`}
                /* the mouse has already opened it by pointing, so a click must not shut it again */
                onClick={(e) => { const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse"; setBoard(shown && !mouse ? null : label); }}
              >
                {label}
                <svg viewBox="0 0 14 10" aria-hidden="true"><path d="m2 2 5 5 5-5" /></svg>
              </button>
              <div className="nav-board" id={`nav-${label}`}>{items.map((item) => link(item))}</div>
            </div>
          );
        })}
      </nav>
    </header>
  );
}
