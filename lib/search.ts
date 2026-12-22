/** Letters without accents, so "pokemon" finds "Pokémon". */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const wordsOf = (text: string): string[] => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];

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

/** Puts the ones with exactly this title first: "Monster" before "Monster Musume". The order stays the same otherwise. */
export function exactFirst<T>(items: T[], typed: string, titleOf: (item: T) => string): T[] {
  const name = wordsOf(typed).join("");
  const isExact = (item: T) => wordsOf(titleOf(item)).join("") === name;
  return [...items.filter(isExact), ...items.filter((item) => !isExact(item))];
}
