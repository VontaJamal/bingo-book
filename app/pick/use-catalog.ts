import { useCallback, useEffect, useRef, useState } from "react";
import { type Anime, CatalogBusyError, fetchPage, type Query } from "../../lib/catalog";

interface State {
  anime: Anime[];
  page: number;
  hasMore: boolean;
  status: "loading" | "ready" | "error";
  error: string;
}

const EMPTY: State = { anime: [], page: 0, hasMore: false, status: "loading", error: "" };

const explain = (error: unknown): string =>
  error instanceof CatalogBusyError
    ? `The catalog needs a breather. Try again in ${error.retryAfterSeconds} seconds.`
    : "The catalog didn't answer. Check your connection and try again.";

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
    setState({ ...from, status: "loading", error: "" });
    try {
      const next = await fetchPage(JSON.parse(key) as Query, from.page + 1, controller.signal);
      if (controller.signal.aborted) return;
      const known = new Set(from.anime.map((a) => a.id));
      const loaded: State = {
        anime: [...from.anime, ...next.anime.filter((a) => !known.has(a.id))],
        page: from.page + 1,
        hasMore: next.hasMore,
        status: "ready",
        error: "",
      };
      cache.current.set(key, loaded);
      setState(loaded);
    } catch (error) {
      if (!controller.signal.aborted) setState({ ...from, status: "error", error: explain(error) });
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
