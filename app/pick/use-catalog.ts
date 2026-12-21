import { useCallback, useEffect, useRef, useState } from "react";
import { addPage, type Anime, CatalogBusyError, fetchPage, type Query, type SavedCategory } from "../../lib/catalog";

interface State {
  anime: Anime[];
  page: number;
  hasMore: boolean;
  status: "loading" | "ready" | "error";
}

const EMPTY: State = { anime: [], page: 0, hasMore: false, status: "loading" };

const wait = (seconds: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, seconds * 1000);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); });
  });

/** AniList only takes so many requests a minute, so when it's busy, wait and ask again. */
async function fetchWhenFree(query: Query, page: number, signal: AbortSignal) {
  for (;;) {
    try {
      return await fetchPage(query, page, signal);
    } catch (error) {
      if (!(error instanceof CatalogBusyError) || signal.aborted) throw error;
      await wait(error.retryAfterSeconds, signal);
    }
  }
}

/** The first pages of a category come with the site, so they show without asking AniList. */
async function saved(query: Query): Promise<State | null> {
  if (!("category" in query)) return null;
  const { default: categories } = await import("../../data/catalog.json");
  const category = (categories as Record<string, SavedCategory | undefined>)[query.category];
  return category ? { ...category, status: "ready" } : null;
}

/** Loads a category or search page by page, and remembers what it has loaded. */
export function useCatalog(query: Query) {
  const key = JSON.stringify(query);
  const cache = useRef(new Map<string, State>());
  const request = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>(EMPTY);

  const load = useCallback(async (from: State) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setState({ ...from, status: "loading" });
    try {
      const asked = JSON.parse(key) as Query;
      let loaded = from.page === 0 ? await saved(asked) : null;
      if (!loaded && !signal.aborted) {
        const next = await fetchWhenFree(asked, from.page + 1, signal);
        loaded = { anime: addPage(from.anime, next.anime, asked), page: from.page + 1, hasMore: next.hasMore, status: "ready" };
      }
      if (signal.aborted || !loaded) return;
      cache.current.set(key, loaded);
      setState(loaded);
    } catch {
      if (!signal.aborted) setState({ ...from, status: "error" });
    }
  }, [key]);

  useEffect(() => {
    const cached = cache.current.get(key);
    if (cached) {
      request.current?.abort();
      setState(cached);
    } else {
      void load(EMPTY);
    }
    return () => request.current?.abort();
  }, [key, load]);

  return { ...state, loadMore: () => void load(state) };
}
