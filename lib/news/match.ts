import { withoutSeason } from "../catalog";
import type { Story } from "./story";

/** Names that are also ordinary words. */
const ORDINARY = new Set([
  ..."backflip bleach bubble charlotte claymore cyberpunk drifters erased gamers listeners medalist monster nana orange overlord paprika pluto plunderer redline shiki".split(" "),
  "your name", "golden time", "golden boy", "ghost stories", "baby steps", "black cat", "heroic age", "prison school", "blue box", "wolf children",
]);
/** So ordinary that a headline never settles it: "gets another season". Only what a story is filed under does. */
const TOO_ORDINARY = new Set("another blood days gate given hundred magi memories".split(" "));
/** After an ordinary word, these say that it's the name of a show. */
const SAYS_SHOW = new Set("anime manga season movie film tybw episode ova sequel remake reboot thousand volume chapter spinoff".split(" "));

const toWords = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replaceAll("×", "x")
    .replace(/\p{M}|['’‘]/gu, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

export interface Named<T> {
  show: T;
  /** Every way news writes its name. */
  names: string[][];
}

/** "Demon Slayer: Kimetsu no Yaiba Season 2" is "Demon Slayer" in the news. */
export function namesOf(title: string): string[][] {
  const whole = withoutSeason(title);
  const start = whole.split(/:\s|\s[-–—]/)[0] ?? whole;
  const all = [whole, start].map(toWords).filter((words) => words.join("").length > 2);
  return all.filter((words, i) => all.findIndex((other) => other.join(" ") === words.join(" ")) === i);
}

export const nameAll = <T extends { label: string }>(shows: T[]): Named<T>[] => shows.map((show) => ({ show, names: namesOf(show.label) }));

function mentions(headline: string[], words: string[]): boolean {
  const name = words.join(" ");
  if (name.length < 4 || TOO_ORDINARY.has(name)) return false;
  return headline.some((_, start) =>
    words.every((word, i) => headline[start + i] === word) &&
    (!ORDINARY.has(name) || SAYS_SHOW.has(headline[start + words.length] ?? "")));
}

/**
 * The shows a story is about: named in the headline, or what the source filed it under. A
 * show's name can be an ordinary word, like "Monster", so those need more than the word.
 */
export function showsIn<T>(story: Pick<Story, "title" | "topics">, shows: Named<T>[]): T[] {
  const headline = toWords(story.title);
  const topics = new Set(story.topics.map((topic) => toWords(topic).join(" ")));
  return shows
    .filter(({ names }) => names.some((name) => topics.has(name.join(" ")) || mentions(headline, name)))
    .map(({ show }) => show);
}
