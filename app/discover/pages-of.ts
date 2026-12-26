import { useEffect, useRef, useState } from "react";
import { whenFree } from "../../lib/catalog";

/** When AniList is full, the browser sometimes can't tell that from a lost connection. So a list that has nothing yet asks again. */
const TRIES = 4;
const TRY_AGAIN_MS = 20_000;

interface Pages<T> {
  items: T[];
  page: number;
  hasMore: boolean;
}

/**
 * Makes a hook for lists that load page by page, one for each `of`. What has loaded is kept while someone moves around
 * the site. `load` can leave things out: when nothing of a page is new, the next one comes right after it. A component
 * that switches to another list needs that as its `key`.
 */
export function pagesOf<T, Of extends string = "">(load: (page: number, signal: AbortSignal, of: Of) => Promise<{ items: T[]; hasMore: boolean }>, keyOf: (item: T) => string | number) {
  const lists = new Map<Of, Pages<T>>();
  const listOf = (of: Of): Pages<T> => lists.get(of) ?? { items: [], page: 0, hasMore: true };

  return function usePages(of: Of) {
    const [state, setState] = useState(() => listOf(of));
    const [hasFailed, setHasFailed] = useState(false);
    const request = useRef<AbortController | null>(null);
    const tries = useRef(0);
    const again = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => {
      clearTimeout(again.current);
      request.current?.abort();
      request.current = null;
    }, []);

    const loadMore = async () => {
      let all = listOf(of);
      if (!all.hasMore || request.current) return;
      const controller = new AbortController();
      const { signal } = controller;
      request.current = controller;
      try {
        for (let isLonger = false; !isLonger && all.hasMore;) {
          const page = all.page + 1;
          const next = await whenFree(() => load(page, signal, of), signal);
          if (signal.aborted) return;
          const known = new Set(all.items.map(keyOf));
          const fresh = next.items.filter((item) => !known.has(keyOf(item)));
          all = { items: [...all.items, ...fresh], page, hasMore: next.hasMore };
          lists.set(of, all);
          isLonger = fresh.length > 0;
        }
        setState(all);
      } catch {
        if (signal.aborted) return;
        tries.current += 1;
        if (all.page === 0 && tries.current < TRIES) again.current = setTimeout(() => void loadMore(), TRY_AGAIN_MS);
        // After that, or further along, the next bit of scrolling asks again.
        else setHasFailed(true);
      } finally {
        if (request.current === controller) request.current = null;
      }
    };
    return { ...state, hasFailed, loadMore: () => void loadMore() };
  };
}
