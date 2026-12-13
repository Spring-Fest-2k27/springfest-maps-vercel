import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { useTypeScriptCli: false },
  allowedDevOrigins: ["127.0.0.1", "localhost", "10.211.71.54", "10.143.239.54"],
};

export default nextConfig;
