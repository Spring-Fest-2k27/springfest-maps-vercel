import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Pictures are reused straight from the browser's cache for a day, then refreshed in the background.
  headers: async () => [{
    source: "/:all*(webp|png|jpg|jpeg|svg|mp4)",
    headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
  }],
  // The Maps page supplies its own MapLibre worker from public/.
};

export default nextConfig;
