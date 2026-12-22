import type { NextConfig } from "next";
import { SOURCES } from "./lib/news/sources";

const isLive = process.env.NODE_ENV === "production";

/** What pages may load. A new place for pictures, fonts or data has to be added here. */
const POLICY = [
  "default-src 'self'",
  // Next.js puts its own scripts inside the page, and reloads changes with eval while developing.
  `script-src 'self' 'unsafe-inline'${isLive ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://*.anilist.co",
  `connect-src 'self' https://graphql.anilist.co${isLive ? "" : " ws:"}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const HEADERS = {
  "Content-Security-Policy": POLICY,
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  ...(process.env.TESTERS && { "X-Robots-Tag": "noindex" }),
  ...(isLive && { "Strict-Transport-Security": "max-age=31536000" }),
};

const config: NextConfig = {
  env: { HAS_ACCOUNTS: process.env.DATABASE_URL ? "yes" : "no" },
  poweredByHeader: false,
  // Pictures in the news are fetched and made smaller by this site, so the policy above doesn't have to let
  // the news sites in, and they don't learn who's reading. Only their own picture folders are allowed.
  images: {
    remotePatterns: SOURCES.flatMap(({ pictures }) => pictures.map(({ host, folder = "/" }) => ({ protocol: "https" as const, hostname: host, port: "", pathname: `${folder}**` }))),
    maximumRedirects: 0,
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
  headers: async () => [{ source: "/:path*", headers: Object.entries(HEADERS).map(([key, value]) => ({ key, value })) }],
  // Its button sits on top of the page. Errors still show.
  devIndicators: false,
};

export default config;
