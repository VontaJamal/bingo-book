/** Letters without accents, so "pokemon" finds "Pokémon". */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const wordsOf = (text: string): string[] => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Whether every typed word starts a word of the title, in any order: "champ sam" finds
 * "Samurai Champloo". Spaces don't have to be in the right places: "mushishi" finds "Mushi-Shi".
 */
export function matches(title: string, typed: string): boolean {
  const words = wordsOf(title);
  const asked = wordsOf(typed);
  if (asked.length === 0) return false;
  return asked.every((start) => words.some((word) => word.startsWith(start))) || words.join("").startsWith(asked.join(""));
}

/** Other names only count from here on. Up to then, almost anything has one that starts like that: Grimgar is "Hai to Gensou no Grimgar". */
const LONG = 5;
/** Up to here, the start of a title says more than a word further along: "one" is One Piece, not To Me, The One Who Loved You. */
const SHORT = 3;

/**
 * How well a show fits what's typed: 0 is exactly its title, 1 starts like it, 2 has it further along, and null doesn't
 * fit. The first name is the title people see. The others are what else it's called, like "Shingeki no Kyojin" or "AoT".
 */
function closeness([title = "", ...others]: string[], typed: string): number | null {
  const start = wordsOf(typed).join("");
  const isLong = start.length >= LONG || /[^a-z0-9]/.test(start);
  const joined = (name: string) => wordsOf(name).join("");
  if (start === "") return null;
  if (joined(title) === start) return 0;
  // Short ones count when they're whole, like "AoT". They don't go first, or "one" would be an anime called "001".
  if (others.some((name) => joined(name) === start)) return 1;
  const known = isLong ? [title, ...others] : [title];
  if (known.some((name) => joined(name).startsWith(start))) return 1;
  return known.some((name) => matches(name, typed)) ? 2 : null;
}

/** The ones that fit what's typed, closest first. The order stays the same otherwise. */
export function searched<T>(items: T[], typed: string, namesOf: (item: T) => string[]): T[] {
  const [exact, starts, inside] = [0, 1, 2].map((): T[] => []) as [T[], T[], T[]];
  for (const item of items) {
    const at = closeness(namesOf(item), typed);
    if (at !== null) [exact, starts, inside][at]!.push(item);
  }
  const best = [...exact, ...starts];
  return best.length > 0 && wordsOf(typed).join("").length <= SHORT ? best : [...best, ...inside];
}
