import type { Anime } from "./catalog";
import type { EpisodeNames } from "./episode-names";

/** What the list of shows to start later is called, everywhere it has a name. */
export const UP_NEXT = "Up Next";

/** What the parts of a watch list are called on a profile other people see. There they say what that person is doing. */
export const THEIRS = { watching: "Watching now", wanted: "Wants to watch", upcoming: "Waiting on" };

/** The same list, for a show that isn't out yet. */
export const WAITING = { choice: "Waiting on it", tag: "Waiting" };

/** What to say when a show goes on the watch list, or to its other half. */
export const sayListed = (to: "watching" | "wanted", wasListed: boolean, list = "watch list"): string =>
  wasListed ? `Moved to ${to === "watching" ? "Watching" : UP_NEXT}` : `Added to your ${list}`;

/** An anime on the watch list. */
export interface Listed extends Anime {
  /** The last episode they watched, 0 when they've only just started. Left out until they start. */
  episode?: number;
}

/** When something comes out, as far as anyone has said. Whatever isn't known is null, and never guessed. */
export interface Release {
  year: number | null;
  month: number | null;
  day: number | null;
  season: { name: "WINTER" | "SPRING" | "SUMMER" | "FALL"; year: number } | null;
}

/** What the catalog knows about an anime's episodes and release. */
export interface Episodes {
  /** Null while nobody knows how many there will be. */
  total: number | null;
  /** The next one to come out, for a show that's still airing. */
  next: { episode: number; at: Date } | null;
  /** When it comes out, or null once it's out. */
  coming: Release | null;
  /** Its number on MyAnimeList, to look up what its episodes are called. */
  malId?: number | null;
  /** The names that are known already. */
  names?: EpisodeNames;
}

/** The catalog's seasons are quarters. These are the months they end in. */
const ENDS = { WINTER: 3, SPRING: 6, SUMMER: 9, FALL: 12 };
const SEASONS = { WINTER: "Winter", SPRING: "Spring", SUMMER: "Summer", FALL: "Fall" };

/** The last day it could still come out as planned, as a number like 20270430. Without a date, that's never. */
function lastDay({ year, month, day, season }: Release): number {
  if (year !== null && month !== null) return year * 10_000 + month * 100 + (day ?? 31);
  if (season) return season.year * 10_000 + ENDS[season.name] * 100 + 31;
  return year === null ? Number.POSITIVE_INFINITY : year * 10_000 + 1231;
}

export const bySoonest = (a: Release, b: Release): number => {
  const [first, second] = [lastDay(a), lastDay(b)];
  return first === second ? 0 : first - second;
};

/** "April 4, 2027", "April 2027", "Spring 2027" or "2027": no more than what's known. */
export function sayRelease(release: Release, now = new Date()): string {
  const { year, month, day, season } = release;
  const last = lastDay(release);
  // The date went by and it still isn't out, so it was put off.
  if (last === Number.POSITIVE_INFINITY || last < dayOf(now)) return "No date yet";
  if (year !== null && month !== null) {
    return new Date(year, month - 1, day ?? 1).toLocaleDateString("en", { month: "long", ...(day !== null && { day: "numeric" }), year: "numeric" });
  }
  return season ? `${SEASONS[season.name]} ${season.year}` : `${year}`;
}

/** A day as a number, like 20270403. */
export const dayOf = (date: Date): number => date.getFullYear() * 10_000 + (date.getMonth() + 1) * 100 + date.getDate();

/** Whether an anime can't have been seen yet, because it hasn't come out. One the catalog has no year for is out unless it says otherwise. */
export const isComing = ({ year, starts }: Anime, now = new Date()): boolean =>
  starts !== undefined ? starts > dayOf(now) : year !== null && year > now.getFullYear();

/** What to go by until the catalog has answered: with no year, or a later one, it isn't out. */
export const guessComing = (anime: Anime, now = new Date()): Release | null =>
  isComing(anime, now) || anime.year === null ? { year: anime.year, month: null, day: null, season: null } : null;

/** No anime has this many episodes. It only stops a slip of the finger. */
export const MOST_EPISODES = 9999;

export const isWatching = (one: Listed): boolean => one.episode !== undefined;

export const withoutEpisode = ({ episode: _, ...anime }: Listed): Anime => anime;

/** Keeps an episode between the start and the end of a show. */
export const toEpisode = (episode: number, total: number | null): number =>
  Math.max(0, Math.min(Math.trunc(episode) || 0, total ?? MOST_EPISODES));

/** How far along they are, or undefined for a movie, which has no episodes to count. */
export function sayProgress(episode: number, episodes: Episodes | undefined): string | undefined {
  const total = episodes?.total ?? null;
  if (total === 1) return undefined;
  if (episode === 0) return "Not started yet";
  return total === null ? `Episode ${episode}` : `${episode} of ${total}`;
}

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
