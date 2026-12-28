import { useLayoutEffect } from "react";
import { tabTitle } from "../lib/site";

/**
 * The browser tab's title, for a page that only knows its own in the browser. On a page that was opened
 * directly, Next.js puts in the title from the server a moment later, so this puts the right one back.
 */
export function useTabTitle(page: string | null) {
  useLayoutEffect(() => {
    if (!page) return;
    const title = tabTitle(page);
    const keep = () => {
      if (document.title !== title) document.title = title;
    };
    keep();
    const observer = new MutationObserver(keep);
    observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [page]);
}
