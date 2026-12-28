"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** Long enough that a page that opens right away isn't announced. */
const SAY_MS = 700;
/** Nothing takes this long. The click led back to the same page. */
const GIVE_UP_MS = 15_000;

/** Lets the slash of the last page change finish now. React holds the next page back until it has. */
function finishSlash() {
  for (const motion of document.getAnimations()) {
    if (motion.effect instanceof KeyframeEffect && motion.effect.pseudoElement?.startsWith("::view-transition")) motion.finish();
  }
}

/**
 * Shows that a click on a link worked, until its page is there. It listens in one place, so every link has it.
 * The looks are in globals.css, under "What a click does".
 */
export function ClickFeedback() {
  const address = `${usePathname()}?${useSearchParams()}`;
  const stop = useRef(() => {});
  const words = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => () => stop.current(), [address]);

  useEffect(() => {
    const { documentElement: page } = document;

    const start = (link: HTMLAnchorElement) => {
      stop.current();
      finishSlash();
      page.toggleAttribute("data-going", true);
      link.toggleAttribute("data-going", true);
      const say = setTimeout(() => { if (words.current) words.current.textContent = "Loading…"; }, SAY_MS);
      const giveUp = setTimeout(() => stop.current(), GIVE_UP_MS);
      stop.current = () => {
        clearTimeout(say);
        clearTimeout(giveUp);
        page.removeAttribute("data-going");
        link.removeAttribute("data-going");
        if (words.current) words.current.textContent = "";
        stop.current = () => {};
      };
    };

    // The end of a drag also clicks the link that was dragged, and that click is cancelled before it gets to the link.
    let isCancelled = false;
    const onCapture = (event: MouseEvent) => { isCancelled = event.defaultPrevented; };
    const onClick = (event: MouseEvent) => {
      // Next.js takes over the click on a link it opens. It leaves the ones for a new tab to the browser.
      const link = event.defaultPrevented && !isCancelled && event.target instanceof Element && event.target.closest("a");
      if (!link || link.origin !== location.origin) return;
      if (link.pathname !== location.pathname || link.search !== location.search) start(link);
    };

    document.addEventListener("click", onCapture, true);
    document.addEventListener("click", onClick);
    addEventListener("popstate", finishSlash);
    return () => {
      document.removeEventListener("click", onCapture, true);
      document.removeEventListener("click", onClick);
      removeEventListener("popstate", finishSlash);
      stop.current();
    };
  }, []);

  return (
    <>
      <div className="going" aria-hidden="true" />
      <p ref={words} className="sr-only" role="status" />
    </>
  );
}
