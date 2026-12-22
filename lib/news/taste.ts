/** How many of the shows someone likes are in each genre, from 0 to 1. */
export type Taste = Map<string, number>;

/** Close enough to what someone likes to tell them about it. */
const CLOSE = 0.35;
/** With fewer shows than this, it's too early to say what someone likes. */
const ENOUGH = 3;

export function tasteOf(liked: string[][]): Taste | null {
  if (liked.length < ENOUGH) return null;
  const counts: Taste = new Map();
  for (const genres of liked) for (const genre of genres) counts.set(genre, (counts.get(genre) ?? 0) + 1 / liked.length);
  return counts;
}

/** Whether something in these genres is likely to be for them. Without a taste to go by, everything is. */
export function suits(taste: Taste | null, genres: string[]): boolean {
  if (!taste) return true;
  if (genres.length === 0) return false;
  return genres.reduce((sum, genre) => sum + (taste.get(genre) ?? 0), 0) / genres.length >= CLOSE;
}

/** The genres that made it a match, strongest first. */
export const reasons = (taste: Taste | null, genres: string[]): string[] =>
  taste ? genres.filter((genre) => (taste.get(genre) ?? 0) >= CLOSE).sort((a, b) => (taste.get(b) ?? 0) - (taste.get(a) ?? 0)).slice(0, 2) : [];
