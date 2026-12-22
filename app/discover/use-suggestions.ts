import { useLayoutEffect, useState } from "react";
import { type Board, byRank } from "../../lib/board";
import { type Anime, fetchRecommendations, isLaterSeason, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";

const ASKED = 8; // shows to ask about, best first
const ROWS = 3;
const PER_ROW = 9;
const WORTH_A_ROW = 4;

export interface Suggestion {
  because: Show;
  anime: Anime[];
}

/** The anime to ask about for a show. A whole franchise goes by its first series. */
const seedOf = (show: Show): number | undefined => show.id ?? show.includes[0];

/** What has been answered, so that coming back to the page doesn't ask again. */
const answers = new Map<string, Map<number, Anime[]>>();

/** Anime that people with the same favorites liked, a few for each of the best shows on the board. `coming` is how many rows to hold a place for. */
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

  const used = new Set<number>();
  const rows: Suggestion[] = [];
  for (const because of best) {
    if (rows.length === ROWS) break;
    const fresh = (answer?.get(seedOf(because) ?? 0) ?? []).filter((anime) => !isKnown(anime) && !isLaterSeason(anime.title) && !used.has(anime.id)).slice(0, PER_ROW);
    if (fresh.length < WORTH_A_ROW) continue;
    for (const { id } of fresh) used.add(id);
    rows.push({ because, anime: fresh });
  }
  return { rows, coming: answer || hasFailed ? 0 : Math.min(ROWS, best.length) };
}
