import type { Board } from "./board";
import { GRADES } from "./rankings";
import type { Show } from "./shows";

/** One anime someone ranked. A whole franchise has one of these for every part. */
export interface Ranked {
  /** Its catalog id. */
  anime: number;
  /** The show's name on the board, which the parts of a franchise share. */
  show: string;
  label: string;
  cover: string | null;
  /** The part that stands for the show. */
  isMain: boolean;
  /** 0 is Mt. Rushmore, 1 is S+, and so on down the scale. */
  place: number;
}

/** A show the way it's asked about: where it's ranked, and every anime that counts as it. */
export interface Asked {
  place: number;
  ids: number[];
}

/** Far more than anyone has seen, and few enough to look up. */
export const MOST_RANKED = 5000;

/** Everything on a board that has a place, by catalog id. An anime ranked by itself goes before the franchise it's in. */
export function rankedOf(shows: Show[], board: Board): Ranked[] {
  const all = shows.flatMap((show): Ranked[] => {
    const grade = board.grades[show.name];
    const place = board.four.includes(show.name) ? 0 : grade ? GRADES.indexOf(grade) + 1 : -1;
    if (place < 0) return [];
    const main = show.id ?? show.cover?.id ?? show.includes[0];
    const ids = [...new Set([...(main === undefined ? [] : [main]), ...(show.isFranchise ? show.includes : [])])];
    return ids.map((anime) => ({ anime, show: show.name, label: show.label, cover: show.cover?.large ?? null, isMain: anime === main, place }));
  });
  const found = new Map<number, Ranked>();
  for (const one of [...all.filter(({ isMain }) => isMain), ...all]) if (!found.has(one.anime)) found.set(one.anime, one);
  return [...found.values()].slice(0, MOST_RANKED);
}

export function toAsked(ranked: Ranked[]): Asked[] {
  const shows = new Map<string, Asked>();
  for (const { show, place, anime } of ranked) {
    const asked = shows.get(show);
    if (asked) asked.ids.push(anime);
    else shows.set(show, { place, ids: [anime] });
  }
  return [...shows.values()];
}

const isWhole = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;

/** Reads what a browser asked with, or null when it isn't something the page would send. */
export function readAsked(value: unknown): Asked[] | null {
  if (!Array.isArray(value) || value.length > MOST_RANKED) return null;
  let count = 0;
  for (const one of value as Partial<Asked>[]) {
    if (typeof one !== "object" || one === null || !isWhole(one.place, GRADES.length) || !Array.isArray(one.ids)) return null;
    if (!one.ids.every((id) => isWhole(id, 2_147_483_647))) return null;
    count += one.ids.length;
  }
  return count <= MOST_RANKED ? (value as Asked[]) : null;
}

/** Up to here, a grade means they love it: S+ to A+. */
const LOVED = 4;
/** A place on Mt. Rushmore is as good as an S+ when grades are compared. */
const gap = (a: number, b: number) => Math.abs(Math.max(a, 1) - Math.max(b, 1));
const say = (place: number) => (GRADES[place - 1] ?? "").replace("-", "−");
const list = (names: string[]) => (names.length > 2 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(" and "));

export interface Alike {
  score: number;
  /** Why this person is shown, to the one who's looking. */
  why: string;
}

/** How much two people like the same things, or null when they don't. Every show counts once, however many parts match. */
export function compare(mine: Asked[], theirs: Pick<Ranked, "anime" | "show" | "label" | "place">[]): Alike | null {
  const byAnime = new Map(theirs.map((one) => [one.anime, one]));
  const used = new Set<string>();
  const pairs = mine.flatMap(({ place, ids }) => {
    const [best] = ids.flatMap((id) => byAnime.get(id) ?? []).filter(({ show }) => !used.has(show)).sort((a, b) => a.place - b.place);
    if (!best) return [];
    used.add(best.show);
    return [{ label: best.label, mine: place, theirs: best.place }];
  });

  const both = pairs.filter((one) => one.mine === 0 && one.theirs === 0);
  const onTheirs = pairs.filter((one) => one.theirs === 0 && one.mine > 0 && one.mine <= LOVED);
  const onMine = pairs.filter((one) => one.mine === 0 && one.theirs > 0 && one.theirs <= LOVED);
  const agreed = pairs.filter((one) => gap(one.mine, one.theirs) <= 1);
  const apart = pairs.filter((one) => gap(one.mine, one.theirs) >= 5);
  const score = both.length * 6 + (onTheirs.length + onMine.length) * 3 + agreed.length - apart.length;
  if (score <= 0) return null;

  const [first] = onTheirs.sort((a, b) => a.mine - b.mine);
  const [second] = onMine.sort((a, b) => a.theirs - b.theirs);
  if (both.length > 0) return { score, why: `You both have ${list(both.map(({ label }) => label))} on Mt. Rushmore` };
  if (first) return { score, why: `${first.label} is on their Mt. Rushmore, and you gave it ${say(first.mine)}` };
  if (second) return { score, why: `${second.label} is on your Mt. Rushmore, and they gave it ${say(second.theirs)}` };
  if (agreed.length >= 3) return { score, why: `You agree on ${agreed.length} of the ${pairs.length} shows you’ve both graded` };
  return null;
}

/** What someone thinks of a show, for a list of people who have it. */
export const sayPlace = (place: number, label: string): string => (place === 0 ? `${label} is on their Mt. Rushmore` : `Gave ${label} ${say(place)}`);
