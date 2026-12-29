import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { type Board, byRank } from "../../lib/board";
import { type Anime, fetchRecommendations, MOST_ASKED, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { type Fans, ON_RUSHMORE, rank, ROWS, type Taste, tasteOf, toMore, toSuggestions, WEIGHT } from "../../lib/suggestions";

const ASKED = 8; // shows to ask everything about, best first
const TIMES_25 = 4; // as much as AniList has for most shows
const MOST_GRADED = 100; // shows that count, so a long list doesn't use up what AniList takes in a minute

export interface Suggestion {
  id: number | null;
  /** The favorite it's for. Null for the row that comes from everything they graded. */
  because: Show | null;
  anime: Anime[];
  /** There's more to come, as far as anyone knows. Not while asking for it doesn't work. */
  hasMore: boolean;
}

/** The anime to ask about for a show. A whole franchise goes by its first series. */
const seedOf = (show: Show): number | undefined => show.id ?? show.includes[0];

/** The shows that count, best first. */
function gradedOf(shows: Show[], board: Board): Show[] {
  const byName = new Map(shows.map((show) => [show.name, show]));
  return byRank(board).flatMap((name) => byName.get(name) ?? []).filter(seedOf);
}

const toCome = (graded: Show[]): number => Math.min(ROWS, graded.length) + (graded.length > ROWS ? 1 : 0);

/** How many rows to hold a place for before anything is looked up. */
export const rowsToCome = (shows: Show[], board: Board): number => toCome(gradedOf(shows, board));

/** What was added to the end of a row, and the shows in it that this came from. */
interface Added {
  anime: Anime[];
  from: ReadonlySet<number>;
}

interface Answer {
  found: ReadonlyMap<number, Fans>;
  taste: Taste;
  /** By row, with null for the one that comes from everything. */
  added: Map<number | null, Added>;
}

/** What has been answered, so that coming back to the page doesn't ask again. */
const answers = new Map<string, Answer>();

/** The same for each show and how much was asked about it, so that one more grade is one more small question. */
const asked = new Map<string, Fans>();

async function askAbout(ids: number[], times25: number, signal: AbortSignal): Promise<[number, Fans][]> {
  const keyOf = (id: number) => `${id}:${times25}`;
  const missing = ids.filter((id) => !asked.has(keyOf(id)));
  const parts = Array.from({ length: Math.ceil(missing.length / MOST_ASKED) }, (_, i) => missing.slice(i * MOST_ASKED, (i + 1) * MOST_ASKED));
  await Promise.all(
    parts.map(async (part) => {
      const found = await whenFree(() => fetchRecommendations(part, times25, signal), signal);
      for (const [id, fans] of found) asked.set(keyOf(id), fans);
    }),
  );
  return ids.flatMap((id) => {
    const fans = asked.get(keyOf(id));
    return fans ? [[id, fans] as [number, Fans]] : [];
  });
}

/**
 * Anime that people with the same taste liked: a row from everything they graded, and one for each of the best shows on
 * the board. `coming` is how many rows to hold a place for. `grow` adds to the end of a row, from what goes with the
 * shows that are in it.
 */
export function useSuggestions(shows: Show[], board: Board, isKnown: (anime: Anime) => boolean) {
  const graded = gradedOf(shows, board);
  const best = graded.slice(0, ASKED);
  const weightOf = ({ name }: Show) => (board.four.includes(name) ? ON_RUSHMORE : WEIGHT[board.grades[name] ?? "B-"]);
  // The grades that say the most, high or low.
  const telling = graded
    .map((show) => [seedOf(show) as number, weightOf(show)] as const)
    .sort(([, a], [, b]) => Math.abs(b) - Math.abs(a))
    .slice(0, MOST_GRADED);
  const key = JSON.stringify([best.map(seedOf), telling]);
  const [answer, setAnswer] = useState(() => answers.get(key));
  const [hasFailed, setHasFailed] = useState(false);
  const [, showAdded] = useReducer((times: number) => times + 1, 0);
  /** The rows that got no answer the last time they asked for more. */
  const stuck = useRef(new Set<number | null>());
  /** What stops the questions for more, for each row that's waiting for an answer. */
  const growing = useRef(new Map<number | null, AbortController>());

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    const known = answers.get(key);
    if (known) return setAnswer(known);
    const controller = new AbortController();
    const { signal } = controller;
    const [favorites, weights] = JSON.parse(key) as [number[], [number, number][]];
    const others = weights.filter(([id, weight]) => weight !== 0 && !favorites.includes(id)).map(([id]) => id);
    // Without suggestions, the page still has every category, so a failure stays quiet.
    // When only the best shows get an answer, that's still enough for their rows. The next visit asks for the rest again.
    Promise.all([askAbout(favorites, TIMES_25, signal), askAbout(others, 1, signal).catch(() => null)]).then(
      ([best, rest]) => {
        if (signal.aborted) return;
        const found = new Map([...best, ...(rest ?? [])]);
        const fresh = { found, taste: tasteOf(new Map(weights), found), added: new Map() };
        if (rest) answers.set(key, fresh);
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

  const ranked = useMemo(() => {
    const [, weights] = JSON.parse(key) as [number[], [number, number][]];
    return answer ? rank(new Map(weights), answer.found, answer.taste) : [];
  }, [key, answer]);
  const bySeed = new Map(best.map((show) => [seedOf(show) as number, show]));
  const direct = toSuggestions([...bySeed.keys()], ranked, isKnown);
  const shown = new Set(direct.flatMap(({ anime }) => anime.map(({ id }) => id)));
  const rows = direct.flatMap(({ id, anime }): Suggestion[] => {
    const because = id === null ? null : bySeed.get(id);
    if (because === undefined) return [];
    const added = answer?.added.get(id);
    const all = [...anime, ...(added?.anime ?? []).filter((one) => !shown.has(one.id) && !isKnown(one))];
    return [{ id, because, anime: all, hasMore: !stuck.current.has(id) && all.some((one) => !added?.from.has(one.id)) }];
  });

  const now = { answer, rows, isKnown };
  const latest = useRef(now);
  useEffect(() => void (latest.current = now));

  const grow = async (id: number | null) => {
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
        const found = new Map(await askAbout(next, 1, signal));
        if (signal.aborted) return;
        // Other rows and what they know can have changed since.
        const more = toMore(found, latest.current.rows.flatMap(({ anime }) => anime), latest.current.isKnown, answer.taste);
        answer.added.set(id, { anime: [...added.anime, ...more], from: new Set([...added.from, ...next]) });
        stuck.current.delete(id);
        isLonger = more.length > 0;
      }
    } catch {
      // The next bit of scrolling asks again.
      if (!signal.aborted) stuck.current.add(id);
    } finally {
      if (growing.current.get(id) === controller) growing.current.delete(id);
      if (!signal.aborted) showAdded();
    }
  };

  return { rows, coming: answer || hasFailed ? 0 : toCome(graded), grow: (id: number | null) => void grow(id) };
}
