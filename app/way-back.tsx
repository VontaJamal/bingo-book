"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ComponentProps, type MouseEvent, Suspense, useLayoutEffect, useState } from "react";
import { addressOf, isShow, placeOf, type Way } from "../lib/way-back";

const NAMES = "page-names";
const LAST = "last-page";
const SPOT = "last-spot";

interface Spot {
  page: string;
  top: number;
  /** Whether they're on their way back to it. */
  isBack?: boolean;
}

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Without it, the button has a plainer name.
  }
}

const namesNow = (): Record<string, string> => JSON.parse(read(NAMES) ?? "{}");

/** Says what this page is called, for the back button of the page after it. */
export const PageName = (props: { name: string }) => <Suspense><Named {...props} /></Suspense>;

function Named({ name }: { name: string }) {
  const address = `${usePathname()}?${useSearchParams()}`;
  useLayoutEffect(() => {
    write(NAMES, JSON.stringify({ ...namesNow(), [addressOf(new URL(location.href))]: name }));
  }, [name, address]);
  return null;
}

interface Found extends Way {
  /** How far back it is in the history of this tab, when it's in there. Going back to it keeps the place on the page. */
  steps?: number;
}

/** The page before this one, if that's on this site. */
function findWay(): Found | null {
  const here = addressOf(new URL(location.href));
  const names = namesNow();
  const toWay = (url: URL, steps?: number): Found | null => {
    const label = url.origin === location.origin && addressOf(url) !== here ? placeOf(url, names) : null;
    return label === null ? null : { href: `${url.pathname}${url.search}${url.hash}`, label, ...(steps !== undefined && { steps }) };
  };

  // Not in browsers from before 2026.
  const history = "navigation" in window ? window.navigation : null;
  const now = history?.currentEntry?.index;
  if (history && now !== undefined) {
    const before = history.entries().slice(0, now).reverse();
    for (const [i, { url }] of before.entries()) {
      const way = url && toWay(new URL(url), i + 1);
      if (way) return way;
    }
  } else {
    const last = read(LAST);
    if (last) return toWay(new URL(last, location.origin));
  }
  // A link that was opened in a new tab.
  return document.referrer && (window.history.length === 1 || !history) ? toWay(new URL(document.referrer)) : null;
}

/** Goes back to the page someone came from, at the same spot, and says which one that is. `otherwise` is for a page they opened directly. */
export const BackLink = (props: ComponentProps<typeof WayBack>) => (
  // A page that's built ahead of time doesn't know its full address yet.
  <Suspense fallback={<Link className={props.className} transitionTypes={["back"]} href={props.otherwise.href}>Back to {props.otherwise.label}</Link>}>
    <WayBack {...props} />
  </Suspense>
);

function WayBack({ otherwise, className }: { otherwise: Way; className: string }) {
  const address = `${usePathname()}?${useSearchParams()}`;
  const [found, setFound] = useState<Found | null>(null);
  // By now the address is this page's own, and nothing is on the screen yet.
  useLayoutEffect(() => setFound(findWay()), [address]);

  const { href, label } = found ?? otherwise;
  const goBack = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const spot = JSON.parse(read(SPOT) ?? "null") as Spot | null;
    if (spot) write(SPOT, JSON.stringify({ ...spot, isBack: true }));
    if (!found?.steps) return;
    event.preventDefault();
    history.go(-found.steps);
  };
  return <Link className={className} transitionTypes={["back"]} href={href} onClick={goBack}>Back to {label}</Link>;
}

/**
 * Remembers the last page that isn't a show's, for browsers that can't look at their own history, and how far down it
 * someone was. A browser forgets that when the show's page was reloaded in between.
 */
export function LastPage() {
  const address = `${usePathname()}?${useSearchParams()}`;
  useLayoutEffect(() => {
    const url = new URL(location.href);
    if (isShow(url)) return;
    const page = `${url.pathname}${url.search}`;
    write(LAST, page);

    const spot = JSON.parse(read(SPOT) ?? "null") as Spot | null;
    if (spot?.isBack && spot.page === page) {
      // Right after Next.js scrolls to the top.
      queueMicrotask(() => scrollTo({ top: spot.top, behavior: "instant" }));
    }
    write(SPOT, "null");

    const leave = (event: Event) => {
      if ((event.target as Element).closest("a")) write(SPOT, JSON.stringify({ page, top: scrollY } satisfies Spot));
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, [address]);
  return null;
}
