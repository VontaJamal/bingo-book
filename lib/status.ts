import type { Anime } from "./catalog";
import { isWatching, type Listed, withoutEpisode } from "./watching";

/** Where someone is with an anime that has no grade yet. */
export type Status = "seen" | "watching" | "wanted" | "hidden";

export interface Lists {
  seen: Anime[];
  /** What they're watching and what they want to watch. */
  watch: Listed[];
  /** What they never want to see suggested. */
  hidden: Anime[];
}

export const without = <T extends Anime>(anime: T[], ids: Iterable<number>): T[] => {
  const gone = new Set(ids);
  return anime.filter(({ id }) => !gone.has(id));
};

export function statusOf({ seen, watch, hidden }: Lists, id: number): Status | undefined {
  if (hidden.some((one) => one.id === id)) return "hidden";
  if (seen.some((one) => one.id === id)) return "seen";
  const listed = watch.find((one) => one.id === id);
  return listed && (isWatching(listed) ? "watching" : "wanted");
}

/** Moves anime to one of the four, or with null to none of them. A show they're already watching keeps its episode. */
export function moveTo({ seen, watch, hidden }: Lists, anime: Anime[], to: Status | null): Lists {
  const ids = anime.map(({ id }) => id);
  const episodes = new Map(watch.map(({ id, episode }) => [id, episode]));
  const next = { seen: without(seen, ids), watch: without(watch, ids), hidden: without(hidden, ids) };
  if (to === "seen") next.seen.push(...anime.map(withoutEpisode));
  if (to === "hidden") next.hidden.push(...anime.map(withoutEpisode));
  if (to === "wanted") next.watch.push(...anime.map(withoutEpisode));
  if (to === "watching") next.watch.push(...anime.map((one) => ({ ...one, episode: episodes.get(one.id) ?? 0 })));
  return next;
}

/** Puts some anime back where they were before a change. The others may have changed since then, so they stay. */
export function putBack(now: Lists, before: Lists, ids: number[]): Lists {
  const isBack = new Set(ids);
  const restore = <T extends Anime>(list: T[], old: T[]): T[] => {
    const next = without(list, ids);
    old.forEach((one, at) => isBack.has(one.id) && next.splice(at, 0, one));
    return next;
  };
  return { seen: restore(now.seen, before.seen), watch: restore(now.watch, before.watch), hidden: restore(now.hidden, before.hidden) };
}
