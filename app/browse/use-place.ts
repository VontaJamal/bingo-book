import { type MouseEvent, useLayoutEffect, useRef } from "react";

/** The show someone left each page for. */
const left = new Map<string, string>();

/** Puts someone back where they were when they return from a show. Goes on the page's `main`. */
export function usePlace(page: string) {
  const ref = useRef<HTMLElement>(null);

  // Before anyone sees the page, and right after Next.js scrolls it to the top.
  useLayoutEffect(() => {
    const href = left.get(page);
    if (!href) return;
    left.delete(page);
    queueMicrotask(() => ref.current?.querySelector(`[data-tile] a[href="${CSS.escape(href)}"]`)?.scrollIntoView({ block: "center", inline: "center" }));
  }, [page]);

  return {
    ref,
    onClickCapture(event: MouseEvent) {
      const href = (event.target as Element).closest("[data-tile] a")?.getAttribute("href");
      if (href) left.set(page, href);
    },
  };
}
