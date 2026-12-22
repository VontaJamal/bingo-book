/** Letters without accents, so "pokemon" finds "Pokémon". */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const wordsOf = (text: string): string[] => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** Whether every typed word starts a word of the title, in any order: "champ sam" finds "Samurai Champloo". */
export function matches(title: string, typed: string): boolean {
  const words = wordsOf(title);
  const asked = wordsOf(typed);
  return asked.length > 0 && asked.every((start) => words.some((word) => word.startsWith(start)));
}

/** The ones that match, with titles that begin with what was typed first. The order stays the same otherwise. */
export function search<T>(items: T[], typed: string, titleOf: (item: T) => string): T[] {
  const start = wordsOf(typed).join(" ");
  const found = items.filter((item) => matches(titleOf(item), typed));
  const begins = (item: T) => wordsOf(titleOf(item)).join(" ").startsWith(start);
  return [...found.filter(begins), ...found.filter((item) => !begins(item))];
}
