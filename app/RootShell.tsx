"use client";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HomeShellProvider, type View } from "./home-shell-context";
import Navbar from "./components/navbar/Navbar";
import Toaster from "./Toaster";
import { signOutDone } from "./dashboard/session";
import { onOpenSignIn } from "./signIn";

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
  const [visitor, setVisitor] = useState(0);
  const toSignIn = useRef(false);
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

  const newVisitor = useCallback(() => setVisitor((n) => n + 1), []);

  // The view is set before leaving, so the homepage underneath opens as the sign-in form straight away.
  useEffect(() => onOpenSignIn((replace) => {
    go("signin");
    if (window.location.pathname === "/") { newVisitor(); signOutDone(); return; }
    toSignIn.current = true;
    if (replace) router.replace("/"); else router.push("/");
  }), [go, newVisitor, router]);

  // before painting, so the homepage does not flash up first
  useLayoutEffect(() => {
    if (pathname === "/" && toSignIn.current) {
      toSignIn.current = false;
      signOutDone();
      newVisitor();
    }
    if (pathname === "/" && new URLSearchParams(window.location.search).get("login") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(""); setView("signin");
      window.history.replaceState({}, "", "/");
    }
  }, [pathname, newVisitor]);

  const shellValue = useMemo(() => ({ view, notice, go, visitor, newVisitor }), [view, notice, go, visitor, newVisitor]);
  const mode = !isHome ? "page" : view === "home" ? "home" : "auth";

  return (
    <HomeShellProvider value={shellValue}>
      <div className={"sf-shell sf-" + mode + (pathname === "/maps" ? " sf-maps-route" : pathname === "/events" ? " sf-events-route" : pathname === "/dashboard" ? " sf-dashboard-route" : pathname === "/schedule" ? " sf-schedule-route" : pathname === "/aftermovie" ? " sf-aftermovie-route" : pathname === "/faq" ? " sf-faq-route" : pathname === "/accommodation" ? " sf-accommodation-route" : pathname === "/artist" ? " sf-artist-route" : pathname === "/merch" ? " sf-merch-route" : "")}>
        {mode !== "auth" && <Navbar pathname={pathname} onHome={() => go("home")} onBack={handleBack} />}
        <main className={isHome ? "sf-home-content" : "sf-content"}>{children}</main>
        <Toaster />
      </div>
    </HomeShellProvider>
  );
}

