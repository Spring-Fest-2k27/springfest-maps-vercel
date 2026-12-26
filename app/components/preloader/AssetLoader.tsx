"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { fetchArt, PAGE_ART, PANEL_ART } from "./pageArt";
import { openSite, siteOpen } from "./siteOpen";

/** What the page on screen is still waiting for; the background queue stands aside for it. */
let current: Promise<unknown> = Promise.resolve();
let started = false;

/** The site's lettering, or 2.5 seconds: with a slow font host the page opens in the stand-in fonts. */
const fonts = () => Promise.race([
  Promise.resolve((window as Window & { sfFonts?: Promise<unknown> }).sfFonts)
    .then(() => Promise.all([document.fonts.load("400 16px Oswald"), document.fonts.load("700 16px Cinzel")]))
    .catch(() => {}),
  new Promise((resolve) => window.setTimeout(resolve, 2500)),
]);
const windowLoaded = () => new Promise<void>((resolve) => {
  if (document.readyState === "complete") resolve();
  else window.addEventListener("load", () => resolve(), { once: true });
});

/** False on data saver and slow connections, where the visitor's own page should have the line to itself. */
function canSpareData() {
  const link = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !link?.saveData && !/2g|3g/.test(link?.effectiveType ?? "") && navigator.onLine;
}

async function fetchTheRest(prefetch: (path: string) => void) {
  if (started || !canSpareData()) return;
  started = true;
  const pages = Object.keys(PAGE_ART).filter((path) => path !== window.location.pathname);
  [...pages, "/gallery"].forEach(prefetch);

  const queue = [...PANEL_ART, ...pages.flatMap((path) => PAGE_ART[path])];
  let missed = 0;
  const work = async () => {
    while (queue.length && missed < 3) {
      await current;
      const next = queue.shift();
      if (next && !(await fetchArt(next, "low"))) missed++;
    }
  };
  await Promise.all([work(), work()]);
  if (missed >= 3) { started = false; return; } // the line went down: the "online" event tries again

  // the gallery is a lot of pictures for a phone plan; there it loads when it is opened
  if (window.matchMedia("(max-width: 767px)").matches) return;
  const { GALLERY_MEDIA } = await import("../../gallery/new-gallery/data/galleryMedia");
  queue.push(...GALLERY_MEDIA.flatMap((item) => item.thumbnail ?? []));
  await Promise.all([work(), work()]);
}

/**
 * Opens the site as soon as the page the visitor asked for is ready, whichever page that is, then quietly
 * brings in the other pages so that switching to them is instant.
 */
export default function AssetLoader() {
  const pathname = usePathname();
  const { prefetch } = useRouter();

  useEffect(() => {
    let here = true;
    const art = PAGE_ART[pathname];
    // pages that are not in the list (maps, dashboard, not found) are ready when the browser says so
    current = art ? Promise.all(art.map((a) => fetchArt(a, "high"))) : windowLoaded();
    // a page that sends the visitor elsewhere hands over to the page they land on
    void Promise.all([current, fonts()]).then(() => { if (here) openSite(); });
    return () => { here = false; };
  }, [pathname]);

  useEffect(() => {
    const run = () => { void siteOpen.then(() => fetchTheRest(prefetch)).catch(() => {}); };
    run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [prefetch]);

  return null;
}
