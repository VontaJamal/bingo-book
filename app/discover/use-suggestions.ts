import { useLayoutEffect, useState } from "react";
import { type Board, byRank } from "../../lib/board";
import { type Anime, fetchRecommendations, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { type Match, ROWS, toSuggestions } from "../../lib/suggestions";

const ASKED = 8; // shows to ask about, best first

export interface Suggestion {
  because: Show;
  anime: Anime[];
}

/** The anime to ask about for a show. A whole franchise goes by its first series. */
const seedOf = (show: Show): number | undefined => show.id ?? show.includes[0];

/** What has been answered, so that coming back to the page doesn't ask again. */
const answers = new Map<string, Map<number, Match[]>>();

/** Anime that people with the same favorites liked, a row for each of the best shows on the board. `coming` is how many rows to hold a place for. */
export function useSuggestions(shows: Show[], board: Board, isKnown: (anime: Anime) => boolean): { rows: Suggestion[]; coming: number } {
  const byName = new Map(shows.map((show) => [show.name, show]));
  const best = byRank(board)
    .flatMap((name) => byName.get(name) ?? [])
    .filter(seedOf)
    .slice(0, ASKED);
  const key = JSON.stringify(best.map(seedOf));
  const [answer, setAnswer] = useState(() => answers.get(key));
  const [hasFailed, setHasFailed] = useState(false);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    const known = answers.get(key);
    if (known) return setAnswer(known);
    const controller = new AbortController();
    const { signal } = controller;
    // Without suggestions, the page still has every category, so a failure stays quiet.
    whenFree(() => fetchRecommendations(JSON.parse(key) as number[], signal), signal).then(
      (found) => {
        answers.set(key, found);
        setAnswer(found);
      },
      () => !signal.aborted && setHasFailed(true),
    );
    return () => controller.abort();
  }, [key]);

  const bySeed = new Map(best.map((show) => [seedOf(show) as number, show]));
  const rows = answer
    ? toSuggestions([...bySeed.keys()], answer, isKnown).flatMap(({ id, anime }) => {
        const because = bySeed.get(id);
        return because ? [{ because, anime }] : [];
      })
    : [];
  return { rows, coming: answer || hasFailed ? 0 : Math.min(ROWS, best.length) };
}
