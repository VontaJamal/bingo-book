import type { NextConfig } from "next";
import { PLAYERS } from "./lib/music";
import { SOURCES } from "./lib/news/sources";

const isLive = process.env.NODE_ENV === "production";

const ADDRESS = "https://kageville.com";
/** These lead to the address above. It has to work before a version with this goes up. */
const OTHER_HOSTS = ["www.kageville.com", "anime.nyxline.app"];

/** What pages may load. A new place for pictures, fonts, players or data has to be added here. */
const POLICY = [
  "default-src 'self'",
  // Next.js puts its own scripts inside the page, and reloads changes with eval while developing.
  // The other place has Cloudflare's visitor counter, which it adds to the live site's pages. That reports back to the site itself.
  `script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com${isLive ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://*.anilist.co",
  `connect-src 'self' https://graphql.anilist.co https://api.tenrai.org${isLive ? "" : " ws:"}`,
  `frame-src ${PLAYERS.join(" ")}`,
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
  ...(process.env.HIDDEN && { "X-Robots-Tag": "noindex" }),
  ...(isLive && { "Strict-Transport-Security": "max-age=31536000" }),
};

const config: NextConfig = {
  // A host that keeps its secrets out of the build says so with HAS_ACCOUNTS=yes.
  env: { HAS_ACCOUNTS: process.env.HAS_ACCOUNTS ?? (process.env.DATABASE_URL ? "yes" : "no") },
  poweredByHeader: false,
  // Tools for building, which the running site never opens. Cloudflare has a limit on the size of a site.
  outputFileTracingExcludes: {
    "**": ["prisma", "@prisma/{dev,engines,fetch-engine,get-platform,studio-core,config}", "@electric-sql", "@opennextjs", "@cloudflare", "cloudflare", "wrangler", "workerd", "miniflare", "@rolldown", "esbuild", "@esbuild", "@tailwindcss", "tailwindcss", "typescript", "vitest", "vite"]
      .map((name) => `node_modules/${name}/**`)
      .concat("node_modules/@prisma/client/runtime/*.{mysql,sqlite,sqlserver,cockroachdb}.*"),
  },
  // Pictures in the news are fetched and made smaller by this site, so the policy above doesn't have to let
  // the news sites in, and they don't learn who's reading. Only their own picture folders are allowed.
  images: {
    remotePatterns: SOURCES.flatMap(({ pictures }) => pictures.map(({ host, folder = "/" }) => ({ protocol: "https" as const, hostname: host, port: "", pathname: `${folder}**` }))),
    maximumRedirects: 0,
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
  headers: async () => [{ source: "/:path*", headers: Object.entries(HEADERS).map(([key, value]) => ({ key, value })) }],
  redirects: async () =>
    // Temporary ones, because browsers keep a permanent one even after it's taken out here.
    OTHER_HOSTS.map((host) => ({ source: "/:path*", has: [{ type: "host" as const, value: host.replaceAll(".", "\\.") }], destination: `${ADDRESS}/:path*`, permanent: false })),
  // Both versions of the main page are ready-made, so nothing has to be put together for each visit. The cookie only
  // picks which one comes first. It doesn't prove who anyone is.
  rewrites: async () => ({
    beforeFiles: ["better-auth.session_token", "__Secure-better-auth.session_token"].map((key) => ({ source: "/", has: [{ type: "cookie" as const, key }], destination: "/home" })),
    afterFiles: [],
    fallback: [],
  }),
  // Its button sits on top of the page. Errors still show.
  devIndicators: false,
};

export default config;
