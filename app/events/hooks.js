import { useEffect } from "react";

/**
 * Keeps --app-h equal to the *visible* height of the screen. Mobile browsers
 * resize the viewport when the address bar slides away, which is what used to
 * leave a blank strip under the page; the page is now pinned to this value.
 */
export function useAppHeight() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const set = () => {
      raf = 0;
      root.style.setProperty("--app-h", `${window.innerHeight}px`);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("resize", queue);
    window.addEventListener("orientationchange", queue);
    return () => {
      window.removeEventListener("resize", queue);
      window.removeEventListener("orientationchange", queue);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}
