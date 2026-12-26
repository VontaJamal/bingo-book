import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { type Board, byRank } from "../../lib/board";
import { type Anime, fetchRecommendations, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { type Match, ROWS, toMore, toSuggestions } from "../../lib/suggestions";

const ASKED = 8; // shows to ask about at once, best first
const TIMES_25 = 4; // as much as AniList has for most shows

export interface Suggestion {
  id: number;
  because: Show;
  anime: Anime[];
  hasMore: boolean;
}

/** The anime to ask about for a show. A whole franchise goes by its first series. */
const seedOf = (show: Show): number | undefined => show.id ?? show.includes[0];

/** What was added to the end of a row, and the shows in it that this came from. */
interface Added {
  anime: Anime[];
  from: ReadonlySet<number>;
}

interface Answer {
  found: Map<number, Match[]>;
  /** By row. */
  added: Map<number, Added>;
}

/** What has been answered, so that coming back to the page doesn't ask again. */
const answers = new Map<string, Answer>();

/**
 * Anime that people with the same favorites liked, a row for each of the best shows on the board. `coming` is how many
 * rows to hold a place for. `grow` adds to the end of a row, from what goes with the shows that are in it.
 */
export function useSuggestions(shows: Show[], board: Board, isKnown: (anime: Anime) => boolean) {
  const byName = new Map(shows.map((show) => [show.name, show]));
  const best = byRank(board)
    .flatMap((name) => byName.get(name) ?? [])
    .filter(seedOf)
    .slice(0, ASKED);
  const key = JSON.stringify(best.map(seedOf));
  const [answer, setAnswer] = useState(() => answers.get(key));
  const [hasFailed, setHasFailed] = useState(false);
  const [, showAdded] = useReducer((times: number) => times + 1, 0);
  /** What stops the questions for more, for each row that's waiting for an answer. */
  const growing = useRef(new Map<number, AbortController>());

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    const known = answers.get(key);
    if (known) return setAnswer(known);
    const controller = new AbortController();
    const { signal } = controller;
    // Without suggestions, the page still has every category, so a failure stays quiet.
    whenFree(() => fetchRecommendations(JSON.parse(key) as number[], TIMES_25, signal), signal).then(
      (found) => {
        const fresh = { found, added: new Map() };
        answers.set(key, fresh);
        setAnswer(fresh);
      },
      () => !signal.aborted && setHasFailed(true),
    );
    return () => controller.abort();
  }, [key]);

  useEffect(() => {
    const waiting = growing.current;
    return () => {
      for (const controller of waiting.values()) controller.abort();
      waiting.clear();
    };
  }, [key]);

  const bySeed = new Map(best.map((show) => [seedOf(show) as number, show]));
  const direct = answer ? toSuggestions([...bySeed.keys()], answer.found, isKnown) : [];
  const shown = new Set(direct.flatMap(({ anime }) => anime.map(({ id }) => id)));
  const rows = direct.flatMap(({ id, anime }): Suggestion[] => {
    const because = bySeed.get(id);
    if (!because) return [];
    const added = answer?.added.get(id);
    const all = [...anime, ...(added?.anime ?? []).filter((one) => !shown.has(one.id) && !isKnown(one))];
    return [{ id, because, anime: all, hasMore: all.some((one) => !added?.from.has(one.id)) }];
  });

  const now = { answer, rows, isKnown };
  const latest = useRef(now);
  useEffect(() => void (latest.current = now));

  const grow = async (id: number) => {
    if (growing.current.has(id)) return;
    const controller = new AbortController();
    const { signal } = controller;
    growing.current.set(id, controller);
    try {
      // Until there's something new. What goes with a few shows can all be in the rows already.
      for (let isLonger = false; !isLonger;) {
        const { answer, rows } = latest.current;
        const row = rows.find((one) => one.id === id);
        const added = answer?.added.get(id) ?? { anime: [], from: new Set<number>() };
        const next = row?.anime.filter((one) => !added.from.has(one.id)).slice(0, ASKED).map((one) => one.id) ?? [];
        if (!answer || next.length === 0) return;
        const found = await whenFree(() => fetchRecommendations(next, 1, signal), signal);
        if (signal.aborted) return;
        // Other rows and what they know can have changed since.
        const more = toMore(found, latest.current.rows.flatMap(({ anime }) => anime), latest.current.isKnown);
        answer.added.set(id, { anime: [...added.anime, ...more], from: new Set([...added.from, ...next]) });
        isLonger = more.length > 0;
      }
      showAdded();
    } catch {
      // The next bit of scrolling asks again.
    } finally {
      if (growing.current.get(id) === controller) growing.current.delete(id);
    }
  };

  return { rows, coming: answer || hasFailed ? 0 : Math.min(ROWS, best.length), grow: (id: number) => void grow(id) };
}
