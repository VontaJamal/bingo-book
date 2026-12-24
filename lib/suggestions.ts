import { type Anime, isLaterSeason, isPartOf, startsWith } from "./catalog";
import type { Grade } from "./rankings";

/** Enough for everything on Mt. Rushmore. */
export const ROWS = 4;
const WORTH_A_ROW = 4;
/** What the row from everything starts with. Like the others, it gets longer as someone scrolls. */
const MOST = 60;

/** What an anime is like. */
export interface Likeness {
  /** How many people have it on a list. */
  popularity: number;
  /** Its genres and tags, like "Shounen", with how many agree, from 0 to 1. */
  traits: ReadonlyMap<string, number>;
}

/** An anime that people suggest to fans of another one. */
export interface Match extends Likeness {
  anime: Anime;
  /** How many more people agree than disagree. */
  votes: number;
}

/** An anime they graded, and what its fans suggest. */
export interface Fans extends Likeness {
  matches: Match[];
}

export interface Row {
  /** The favorite it's for, by its catalog id. Null for the row that comes from everything they graded. */
  id: number | null;
  anime: Anime[];
}

/** How much a show on Mt. Rushmore says about what they like. */
export const ON_RUSHMORE = 1.5;

/** How much a grade says about what they like. Below a B- it counts against what's like it. */
export const WEIGHT: Record<Grade, number> = {
  "S+": 1.2, S: 1, "S-": 0.9,
  "A+": 0.8, A: 0.7, "A-": 0.55,
  "B+": 0.4, B: 0.2, "B-": 0,
  "C+": -0.2, C: -0.4, "C-": -0.5,
  "D+": -0.6, D: -0.7, "D-": -0.8,
  F: -1,
};

/** For an anime nobody has described yet, so it isn't ruled out. */
const LEAST_FIT = 0.05;

/** Who an anime is made for says more about it than any other tag. Someone with mostly shonen up high wants shonen. */
const MADE_FOR = new Set(["Shounen", "Seinen", "Shoujo", "Josei", "Kids"]);
const MADE_FOR_COUNTS = 3;

/** How much an anime is like what they grade high and unlike what they grade low, from `LEAST_FIT` to 1. */
export type Taste = (about: Likeness) => number;

/**
 * What someone likes, learned from everything they graded: with mostly shonen up high, shonen fits. A trait that few
 * anime have says more than one that most have.
 */
export function tasteOf(weights: ReadonlyMap<number, number>, found: ReadonlyMap<number, Fans>): Taste {
  const all = new Map<number, Likeness>(found);
  for (const { matches } of found.values()) for (const match of matches) all.set(match.anime.id, match);
  const having = new Map<string, number>();
  for (const { traits } of all.values()) for (const trait of traits.keys()) having.set(trait, (having.get(trait) ?? 0) + 1);

  const measured = ({ traits }: Likeness) => {
    const told = [...traits].map(([trait, share]) => [trait, share * (MADE_FOR.has(trait) ? MADE_FOR_COUNTS : 1) * Math.sqrt(Math.log(1 + all.size / (having.get(trait) ?? 1)))] as const);
    const length = Math.hypot(...told.map(([, size]) => size)) || 1;
    return told.map(([trait, size]) => [trait, size / length] as const);
  };
  const liked = new Map<string, number>();
  for (const [id, weight] of weights) {
    const about = found.get(id);
    if (about) for (const [trait, size] of measured(about)) liked.set(trait, (liked.get(trait) ?? 0) + weight * size);
  }
  const length = Math.hypot(...liked.values()) || 1;
  return (about) => Math.max(LEAST_FIT, measured(about).reduce((sum, [trait, size]) => sum + (size * (liked.get(trait) ?? 0)) / length, 0));
}

/**
 * Whether it's more of the other one. Suggestions don't say what's a sequel, so a longer title counts too: "Demon Slayer:
 * Kimetsu no Yaiba Swordsmith Village Arc". Not after a single word, or "Monster Musume" would go with "Monster".
 */
const continues = (anime: Anime, other: Anime) =>
  isPartOf(anime, { label: other.title, related: [] }) || (/\p{L}\P{L}+\p{L}/u.test(other.title) && startsWith(anime.title, other.title));

interface Scored {
  anime: Anime;
  score: number;
}

/** Something that goes with what they graded. */
export interface Ranked extends Scored {
  /** How much each show they graded says for it, by catalog id. */
  because: ReadonlyMap<number, number>;
}

const firstWord = (title: string) => /[\p{L}\p{N}]+/u.exec(title.toLowerCase())?.[0] ?? "";

/** With one entry for each show: of "Sand Land" and "Sand Land: The Series", the one that comes first. */
function oncePerShow<One extends Scored>(sorted: One[]): One[] {
  // Versions of a show start with the same word, so nothing else has to be compared.
  const kept = new Map<string, Anime[]>();
  return sorted.filter(({ anime }) => {
    if (isLaterSeason(anime.title)) return false;
    const start = firstWord(anime.title);
    const alike = kept.get(start) ?? [];
    if (alike.some((one) => continues(one, anime) || continues(anime, one))) return false;
    kept.set(start, [...alike, anime]);
    return true;
  });
}

const strongestFirst = (a: Scored, b: Scored) => b.score - a.score;

/** Under this, how many people have it says little, and a handful of votes would put what nobody knows first. */
const FEW = 60_000;

/**
 * How strongly two anime go together. Everybody votes on the big ones, so votes count for less there. Less so for the one
 * they graded, or a favorite as big as Naruto would lose its best matches to a smaller show.
 */
const bond = (match: Match, fans: Fans) => match.votes / (Math.max(FEW, match.popularity) ** 0.5 * Math.max(FEW, fans.popularity) ** 0.25);

/** How much their taste counts next to the votes. High, so someone who loves shonen sees shonen first. */
const TASTE = 4;

/** A favorite has something in its row when it says at least this much of what the strongest reason for it does. */
const REASON = 1 / 3;

/**
 * Everything that goes with what they graded, strongest first. What goes with more of the shows they graded high counts
 * for more, and so does what's to their taste. What goes more with the ones they graded low is left out.
 */
export function rank(weights: ReadonlyMap<number, number>, found: ReadonlyMap<number, Fans>, taste: Taste): Ranked[] {
  const total = new Map<number, Scored & { about: Likeness; because: Map<number, number> }>();
  for (const [id, weight] of weights) {
    const fans = found.get(id);
    if (!fans || weight === 0) continue;
    for (const match of fans.matches) {
      if (match.votes <= 0) continue;
      const share = weight * bond(match, fans);
      const one = total.get(match.anime.id) ?? { anime: match.anime, about: match, score: 0, because: new Map() };
      one.score += share;
      one.because.set(id, share);
      total.set(match.anime.id, one);
    }
  }
  return [...total.values()]
    .filter(({ score }) => score > 0)
    .map(({ anime, about, score, because }) => ({ anime, because, score: score * taste(about) ** TASTE }))
    .sort(strongestFirst);
}

/**
 * A row for each of the best favorites, and one before them for what goes with everything else they graded. An anime is
 * only in one row, of the favorite that says the most for it. A favorite with too little to show leaves its row to the next.
 */
export function toSuggestions(favorites: number[], ranked: Ranked[], isKnown: (anime: Anime) => boolean): Row[] {
  const fresh = oncePerShow(ranked.filter(({ anime }) => !isKnown(anime)));
  let left = favorites;
  for (;;) {
    const ids = left.slice(0, ROWS);
    const rows = ids.map((id) => ({ id, anime: [] as Anime[] }));
    const others: Anime[] = [];
    for (const { anime, because } of fresh) {
      const least = Math.max(...because.values()) * REASON;
      const [best] = rows.filter(({ id }) => (because.get(id) ?? 0) >= least).sort((a, b) => (because.get(b.id) ?? 0) - (because.get(a.id) ?? 0));
      (best?.anime ?? others).push(anime);
    }
    const thin = rows.find(({ anime }) => anime.length < WORTH_A_ROW);
    if (!thin) return others.length < WORTH_A_ROW ? rows : [{ id: null, anime: others.slice(0, MOST) }, ...rows];
    left = left.filter((id) => id !== thin.id);
  }
}

/**
 * What goes on the end of a row, from what people suggest to fans of the shows that are in it already. One that goes
 * with more of those counts for more, and so does what's to their taste. `shown` is everything in the rows, so nothing
 * is there twice.
 */
export function toMore(found: ReadonlyMap<number, Fans>, shown: Anime[], isKnown: (anime: Anime) => boolean, taste: Taste): Anime[] {
  const taken = new Set(shown.map(({ id }) => id));
  const total = new Map<number, Scored>();
  for (const fans of found.values()) {
    for (const match of fans.matches) {
      const { anime, votes } = match;
      if (votes > 0 && !taken.has(anime.id)) total.set(anime.id, { anime, score: (total.get(anime.id)?.score ?? 0) + bond(match, fans) * taste(match) ** TASTE });
    }
  }
  return oncePerShow([...total.values()].filter(({ anime }) => !isKnown(anime)).sort(strongestFirst))
    .map(({ anime }) => anime)
    .filter((anime) => !shown.some((one) => continues(anime, one) || continues(one, anime)));
}
