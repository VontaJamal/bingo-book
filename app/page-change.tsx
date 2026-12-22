"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, ViewTransition } from "react";

/** Slashes start at least this far apart. A page opened sooner fades in. */
const REST_MS = 1000;

/**
 * The browser animates pictures of a page, and clicks don't reach a page while its picture
 * is up. This takes a picture of the old page only, so the new one works right away.
 */
function keepNewPageLive() {
  const { documentElement } = document;
  const started = performance.now();
  documentElement.toggleAttribute("data-live", true);
  const release = () => {
    const hasBegun = document.getAnimations().some(({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith("::view-transition"));
    if (hasBegun || performance.now() - started > 1500) documentElement.removeAttribute("data-live");
    else requestAnimationFrame(release);
  };
  requestAnimationFrame(release);
}

/**
 * Cuts from one page to the next with a slanted slash. The slash is this element, and
 * having it change with the address is what makes React animate the navigation. The
 * motion is in globals.css. Browsers without view transitions just change the page.
 */
export function PageChange() {
  const path = usePathname();
  const shown = useRef(path);
  const lastSlash = useRef(Number.NEGATIVE_INFINITY);

  // This runs after the page changes and before the browser starts to animate it.
  useLayoutEffect(() => {
    if (shown.current === path) return;
    const isQuick = performance.now() - lastSlash.current < REST_MS;
    if (!isQuick) lastSlash.current = performance.now();
    document.documentElement.toggleAttribute("data-quick", isQuick);
    keepNewPageLive();
  }, [path]);

  // The link that was clicked is gone, so the keyboard and screen readers carry on from the new page.
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    if (document.activeElement !== document.body) return;
    const main = document.querySelector("main");
    main?.setAttribute("tabindex", "-1");
    main?.focus({ preventScroll: true });
  }, [path]);

  return (
    <ViewTransition key={path} name="slash" share="slash" enter="slash" exit="slash" default="none">
      <span className="slash" aria-hidden="true" />
    </ViewTransition>
  );
}
