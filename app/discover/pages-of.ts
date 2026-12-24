import { useEffect, useRef, useState } from "react";
import { whenFree } from "../../lib/catalog";

interface Pages<T> {
  items: T[];
  page: number;
  hasMore: boolean;
}

/**
 * Makes a hook for a list that loads page by page. What has loaded is kept while someone moves around the site. `load`
 * can leave things out: when nothing of a page is new, the next one comes right after it.
 */
export function pagesOf<T>(load: (page: number, signal: AbortSignal) => Promise<{ items: T[]; hasMore: boolean }>, keyOf: (item: T) => string | number) {
  let all: Pages<T> = { items: [], page: 0, hasMore: true };

  return function usePages() {
    const [state, setState] = useState(all);
    const [hasFailed, setHasFailed] = useState(false);
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => {
      request.current?.abort();
      request.current = null;
    }, []);

    const loadMore = async () => {
      if (!all.hasMore || request.current) return;
      const controller = new AbortController();
      const { signal } = controller;
      request.current = controller;
      try {
        for (let isLonger = false; !isLonger && all.hasMore;) {
          const page = all.page + 1;
          const next = await whenFree(() => load(page, signal), signal);
          if (signal.aborted) return;
          const known = new Set(all.items.map(keyOf));
          const fresh = next.items.filter((item) => !known.has(keyOf(item)));
          all = { items: [...all.items, ...fresh], page, hasMore: next.hasMore };
          isLonger = fresh.length > 0;
        }
        setState(all);
      } catch {
        // The next bit of scrolling asks again.
        if (!signal.aborted) setHasFailed(true);
      } finally {
        if (request.current === controller) request.current = null;
      }
    };
    return { ...state, hasFailed, loadMore: () => void loadMore() };
  };
}
