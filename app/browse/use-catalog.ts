import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { loadSeasons } from "../use-seasons";
import { addPage, type Anime, fetchPage, type Query, type SavedCategory, type SavedRows, whenFree } from "../../lib/catalog";

interface State {
  anime: Anime[];
  page: number;
  hasMore: boolean;
  status: "loading" | "ready" | "error";
}

const EMPTY: State = { anime: [], page: 0, hasMore: false, status: "loading" };

/** The first pages of a category and its rows come with the site, so they show without asking AniList. */
async function saved(query: Query): Promise<State | null> {
  if (!("category" in query)) return null;
  if (query.row) {
    const { default: saved } = await import("../../data/rows.json");
    const { anime, rows } = saved as SavedRows;
    const row = rows[`${query.category}/${query.row}`];
    return row ? { anime: row.ids.flatMap((id) => anime[id] ?? []), page: row.page, hasMore: row.hasMore, status: "ready" } : null;
  }
  const { default: categories } = await import("../../data/catalog.json");
  const category = (categories as Record<string, SavedCategory | undefined>)[query.category];
  return category ? { ...category, status: "ready" } : null;
}

/** What has loaded, kept while someone moves around the site, so going back shows the same list. */
const cache = new Map<string, State>();

/** Loads a category, a row in one, or a search, page by page. */
export function useCatalog(query: Query) {
  const key = JSON.stringify(query);
  const request = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>(() => cache.get(key) ?? EMPTY);

  const load = useCallback(async (from: State) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setState({ ...from, status: "loading" });
    try {
      await loadSeasons(); // so a show is there once from the start
      const asked = JSON.parse(key) as Query;
      let loaded = from.page === 0 ? await saved(asked) : null;
      if (!loaded && !signal.aborted) {
        const next = await whenFree(() => fetchPage(asked, from.page + 1, signal), signal);
        loaded = { anime: addPage(from.anime, next.anime, asked), page: from.page + 1, hasMore: next.hasMore, status: "ready" };
      }
      if (signal.aborted || !loaded) return;
      cache.set(key, loaded);
      setState(loaded);
    } catch {
      if (!signal.aborted) setState({ ...from, status: "error" });
    }
  }, [key]);

  // A layout effect, so it asks while the slash is still passing. The other kind waits for it.
  useLayoutEffect(() => {
    const cached = cache.get(key);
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
