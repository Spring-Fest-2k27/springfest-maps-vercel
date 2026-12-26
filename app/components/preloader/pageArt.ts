/** The pictures each page shows when it opens. A pair is one picture for most screens and one for screens matching `media`. */
type Art = string | { src: string; media: string; instead: string };

const UPRIGHT = "(max-width: 600px), (max-aspect-ratio: 3/4)"; // the same query as components/scene
const scene = (name: string): Art => ({ src: `/scenes/${name}.webp`, media: UPRIGHT, instead: `/scenes/${name}-tall.webp` });

export const PAGE_ART: Record<string, Art[]> = {
  "/": [
    { src: "/assets/MoonlitPagodaLandscapewithWaterfall.webp", media: "(max-width:767px), (orientation:portrait)", instead: "/assets/GlowingMoonBehindPagoda.webp" },
    "/assets/springfest-wordmark.webp", "/buttons/scroll-parchment-still.webp", "/navbar/logo-springfest.webp", "/navbar/logo-iitkgp.webp",
    ...["cloud2", "cloud5", "cloud7", "nl1", "nl2", "nl6", "nl10"].map((n) => `/assets/${n}.webp`),
  ],
  "/events": [
    { src: "/events/gate.webp", media: "(orientation: portrait)", instead: "/events/gate-mobile.webp" },
    ...["culinary-arts", "dance", "dramatics", "game-fest", "music"].map((n) => `/events/${n}.webp`),
  ],
  "/schedule": [scene("cave-fall")],
  "/artist": ["/artist-assets/wall-demo-wall.webp", ...[1, 2, 3].flatMap((d) => [`/artist-assets/day-${d}.webp`, `/artist-assets/wall-demo-day-${d}.webp`])],
  "/accommodation": [scene("dragon-wheel")],
  "/dashboard": [scene("cauldron"), ...[1, 2, 6, 9, 10].map((n) => `/dashboard/lantern-${n}.webp`)],
  "/faq": [scene("lotus-lake"), "/faq/scroll.webp", "/faq/lotus.webp", "/faq/sky-lantern.webp"],
  "/merch": ["/scenes/lantern-festival.webp"],
  "/aftermovie": [
    { src: "/aftermovie/original.webp", media: "(max-aspect-ratio:1/1)", instead: "/aftermovie/vertical.webp" },
    "/aftermovie/sign-masquerade.webp", "/aftermovie/sign-arabia.webp",
  ],
  "/sponsors": [
    { src: "/sponsors/courtyard.webp", media: "(orientation: portrait)", instead: "/sponsors/courtyard-tall.webp" },
    { src: "/sponsors/wall.webp", media: "(orientation: portrait)", instead: "/sponsors/wall-tall.webp" },
    "/sponsors/lantern-unlit.webp", "/sponsors/lantern-lit.webp", "/sponsors/streak.webp",
  ],
};

/** Opened from inside a page: the sign-in panel and the event window. */
export const PANEL_ART: Art[] = ["/scenes/cauldron-tall.webp", "/assets/springfest-wordmark-small.webp", "/events/modal-stage.webp", "/events/modal-roof.webp"];

const asked = new Map<string, Promise<boolean>>();
/** Longest anything waits for one picture. */
const PATIENCE = 6000;

/** Brings one picture into the browser's cache. Never fails or hangs: resolves to false if it did not arrive. */
export function fetchArt(art: Art, priority: "high" | "low"): Promise<boolean> {
  const url = typeof art === "string" ? art : window.matchMedia(art.media).matches ? art.instead : art.src;
  let result = asked.get(url);
  if (!result) {
    result = new Promise<boolean>((resolve) => {
      const img = new Image();
      img.fetchPriority = priority;
      img.onload = () => resolve(true);
      img.onerror = () => { asked.delete(url); resolve(false); };
      window.setTimeout(() => resolve(false), PATIENCE);
      img.src = url;
    });
    asked.set(url, result);
  }
  return result;
}
