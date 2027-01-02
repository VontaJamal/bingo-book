import type { Into, Side } from "./shelf";

/** Pages that both sides have. */
const PAIRS: Record<Side, string>[] = [{ anime: "/discover", manga: "/manga/discover" }, { anime: "/watch", manga: "/manga/list" }];

/** Where to go from here when someone changes what they're into, or null when this page shows it itself. */
export function placeFor(into: Into, here: string): { href: string; side: Side } | null {
  const isOnManga = here.startsWith("/manga");
  // Your own profile shows either side, or both, settings and your village are for both, and the main address goes to the right one by itself.
  if (here === "/me" || here === "/settings" || here === "/village/yours" || (here === "/" && into === "manga")) return null;
  // One page has the lists of both sides, and one has both boards.
  if (into === "both") {
    if (here === "/manga") return { href: "/", side: "anime" };
    return here === "/manga/list" ? { href: "/watch", side: "anime" } : null;
  }
  if (isOnManga === (into === "manga")) return null;
  const pair = PAIRS.find((one) => one[isOnManga ? "manga" : "anime"] === here) ?? { anime: "/", manga: "/manga" };
  return { href: pair[into], side: into };
}
