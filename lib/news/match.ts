import { withoutSeason } from "../catalog";
import type { News, Story } from "./story";

/** Names that are also ordinary words. */
const ORDINARY = new Set([
  ..."backflip bubble charlotte cyberpunk drifters erased gamers listeners medalist monster monsters nana orange overlord paprika pluto plunderer redline shiki".split(" "),
  "your name", "golden time", "golden boy", "ghost stories", "baby steps", "black cat", "heroic age", "prison school", "blue box", "wolf children",
]);
/** So ordinary that a headline never settles it: "gets another season". Only what a story is filed under does. */
const TOO_ORDINARY = new Set("another blood days gate given hundred magi memories".split(" "));
/** After an ordinary word, these say that it's the name of a show. */
const SAYS_SHOW = new Set("anime manga season movie film episode ova sequel remake reboot volume chapter spinoff franchise creator author".split(" "));

/** What some headlines call a show instead: its Japanese name, or the name of its films. */
const OTHER_NAMES: Record<string, string | string[]> = {
  "apothecary diaries": "Kusuriya no Hitorigoto",
  "attack on titan": "Shingeki no Kyojin",
  "black butler": "Kuroshitsuji",
  "blue box": "Ao no Hako",
  "blue exorcist": "Ao no Exorcist",
  "dan da dan": "Dandadan",
  "demon slayer": ["Kimetsu no Yaiba", "Infinity Castle"],
  "fire force": "Enen no Shouboutai",
  "food wars": "Shokugeki no Souma",
  "fullmetal alchemist": "Hagane no Renkinjutsushi",
  "haikyu": "Haikyuu",
  "hell paradise": "Jigokuraku",
  "my hero academia": "Boku no Hero Academia",
  "rising of the shield hero": "Tate no Yuusha no Nariagari",
  "seraph of the end": "Owari no Seraph",
  "seven deadly sins": "Nanatsu no Taizai",
  "that time i got reincarnated as a slime": "Tensei shitara Slime Datta Ken",
};

/** The words of a name or a headline. "Titan's" counts as "Titan". */
export const toWords = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replaceAll("×", " x ")
    .replace(/['’]s\b/gi, "")
    .replace(/\p{M}|['’‘]/gu, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

/** News often leaves out the "The" a name starts with. */
function toName(title: string): string[] {
  const words = toWords(title);
  return words.length > 2 && words[0] === "the" ? words.slice(1) : words;
}

export interface Named<T> {
  show: T;
  /** Every way news writes its name. */
  names: string[][];
}

/** "Demon Slayer: Kimetsu no Yaiba Season 2" is "Demon Slayer" in the news. */
export function namesOf(title: string): string[][] {
  const whole = withoutSeason(title);
  const start = whole.split(/:\s|\s[-–—]/)[0] ?? whole;
  const others = [OTHER_NAMES[toName(start).join(" ")] ?? []].flat();
  const all = [whole, start, ...others].map(toName).filter((words) => words.join("").length > 2);
  return all.filter((words, i) => all.findIndex((other) => other.join(" ") === words.join(" ")) === i);
}

export const nameAll = <T extends { label: string }>(shows: T[]): Named<T>[] => shows.map((show) => ({ show, names: namesOf(show.label) }));

/** Whether a headline, or a longer title, has a name in it. */
export function mentions(headline: string[], words: string[]): boolean {
  const name = words.join(" ");
  if (name.length < 4 || TOO_ORDINARY.has(name)) return false;
  return headline.some((_, start) =>
    words.every((word, i) => headline[start + i] === word) &&
    (!ORDINARY.has(name) || SAYS_SHOW.has(headline[start + words.length] ?? "")));
}

/** Words that only bring up a show to say something about another: "better than Bleach", "from the Solo Leveling studio". */
const COMPARES_BEFORE = /(?:^| )(?:like|than|rivals?|one of|similar to|inspired by|reminiscent of|fans of|(?:studio|studios|team|director|makers) (?:behind|of))$/;
const COMPARES_AFTER = /^(?:(?:studios?|director|composer|animators?|producers?|voice actors?|stars?)(?: |$)|(?:best|worst|biggest|greatest)(?: \S+){0,2} (?:mistakes?|ideas?|problems?|tricks?|tropes?|flaws?|records?)(?: |$))/;

/** Whether a headline only brings up a show to say something about another one. */
function onlyCompares(headline: string[], names: string[][]): boolean {
  const compared = names.flatMap((name) =>
    headline.flatMap((_, start) =>
      name.every((word, i) => headline[start + i] === word)
        ? [COMPARES_BEFORE.test(headline.slice(0, start).join(" ")) || COMPARES_AFTER.test(headline.slice(start + name.length).join(" "))]
        : []));
  return compared.length > 0 && compared.every(Boolean);
}

/**
 * The shows a story is about: named in the headline, or what the source filed it under. A
 * show's name can be an ordinary word, like "Monster", so those need more than the word.
 * One that's only brought up for comparison, or for who made it, doesn't count, whatever the story is filed under.
 */
export function showsIn<T>(story: Pick<Story, "title" | "topics">, shows: Named<T>[]): T[] {
  const headline = toWords(story.title);
  const topics = new Set(story.topics.map((topic) => toWords(topic).join(" ")));
  return shows
    .filter(({ names }) => names.some((name) => topics.has(name.join(" ")) || mentions(headline, name)) && !onlyCompares(headline, names))
    .map(({ show }) => show);
}

/** Whether a story is about something else in a show's franchise: "Naruto" is in "Boruto: Naruto Next Generations". */
export const isInFranchise = ({ names }: Pick<News, "names">, label: string): boolean =>
  names.some((name) => mentions(toWords(label), toWords(name)));
