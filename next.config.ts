import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: let a phone on the same network open the dev server, e.g.
  // DEV_ALLOWED_ORIGINS=192.168.1.20 in .env.development.local (comma-separated)
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGINS?.split(",").map((s) => s.trim()) ?? [],
  async headers() {
    return [
      {
        // The service worker must always be fresh, and only run our own code
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
