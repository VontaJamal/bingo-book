import type { Anime } from "./catalog";

/** An anime on the watch list. */
export interface Listed extends Anime {
  /** The last episode they watched, 0 when they've only just started. Left out until they start. */
  episode?: number;
}

/** What the catalog knows about an anime's episodes. */
export interface Episodes {
  /** Null while nobody knows how many there will be. */
  total: number | null;
  /** The next one to come out, for a show that's still airing. */
  next: { episode: number; at: Date } | null;
}

/** No anime has this many episodes. It only stops a slip of the finger. */
export const MOST_EPISODES = 9999;

export const isWatching = (one: Listed): boolean => one.episode !== undefined;

export const withoutEpisode = ({ episode: _, ...anime }: Listed): Anime => anime;

/** Keeps an episode between the start and the end of a show. */
export const toEpisode = (episode: number, total: number | null): number =>
  Math.max(0, Math.min(Math.trunc(episode) || 0, total ?? MOST_EPISODES));

/** Whether there's nothing left to watch, now or later. */
export const isDone = (episode: number, { total, next }: Episodes): boolean => total !== null && episode >= total && !next;

/** What's out so far and when the next one comes, or null for a show that isn't airing. */
export function sayNext(episode: number, { next }: Episodes, now = new Date()): string | null {
  if (!next) return null;
  const days = (next.at.getTime() - now.getTime()) / 86_400_000;
  const day = next.at.toLocaleDateString("en", days < 6 ? { weekday: "long" } : { month: "short", day: "numeric" });
  const out = next.episode - 1;
  const left = out - episode;
  if (out === 0) return `Starts ${day}`;
  return left > 0 ? `${left} more out, next ${day}` : `Caught up, next ${day}`;
}
