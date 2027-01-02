/** Where a page's back button goes. */
export interface Way {
  href: string;
  /** Goes after "Back to". */
  label: string;
}

/** What tells two pages apart. How someone got to a show's page isn't part of it. */
export function addressOf(url: URL): string {
  const params = new URLSearchParams(url.search);
  params.delete("from");
  return `${url.pathname}${params.size > 0 ? `?${params}` : ""}`;
}

/** An anime or a manga. */
export const isShow = ({ pathname }: URL): boolean => pathname === "/anime" || pathname === "/manga/title" || pathname.startsWith("/show/");

const NAMES: Record<string, string | undefined> = {
  "/": "the start page",
  "/rankings": "your rankings",
  "/discover": "Discover",
  "/watch": "your watch list",
  "/village": "the Village",
  "/village/yours": "your village",
  "/news": "the news",
  "/manga": "your manga rankings",
  "/manga/discover": "Discover",
  "/manga/list": "your reading list",
  "/me": "your profile",
  "/settings": "your settings",
};

/**
 * What a page is called on the button that goes back to it, or null for one that nobody goes back to, like signing in.
 * `named` has the pages that only know their own name, like a person's.
 */
export function placeOf(url: URL, named: Record<string, string | undefined> = {}): string | null {
  const { pathname, searchParams } = url;
  if (pathname === "/sign-in") return null;
  const name = named[addressOf(url)];
  if (name) return name;
  if (pathname === "/discover") return searchParams.get("studio") ?? (searchParams.get("show") === "hidden" ? "hidden shows" : "Discover");
  if (pathname.startsWith("/u/")) return "their rankings";
  if (isShow(url)) return pathname === "/manga/title" ? "the last manga" : "the last show";
  return NAMES[pathname] ?? "the last page";
}
