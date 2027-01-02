import { EMPTY, restore, type Whole } from "./board";
import type { Anime, SavedCategory } from "./catalog";
import { type Grade, GRADES } from "./rankings";
import type { Saved } from "./saved-data";
import { hasLarge, nameOf } from "./shows";

/** Shows people disagree about, which makes them the fun ones to grade first. */
const DIVISIVE = [16498, 11757, 1535, 20, 101922, 269, 30, 6702, 113415, 21, 20605, 101759];
const TO_GRADE = 8;

/** The genres on the landing page, by their id in the catalog. */
const GENRES = ["shonen", "isekai", "mecha", "swords", "mind-games", "horror", "sports", "romance"] as const;
const PER_GENRE = 4;
/** Shows the catalog tags with a genre that fans wouldn't: Bleach as isekai, Mob Psycho 100 as swords. */
const MISFITS: Record<string, number[]> = { isekai: [269], swords: [21507] };

export interface Genre {
  id: string;
  anime: Anime[];
}

export interface Picks {
  four: Anime[];
  graded: { anime: Anime; grade: Grade }[];
  /** The ones of the four that stand for their franchise, by their name on the board. */
  whole: Record<string, Whole>;
}

export const bestFirst = (graded: Picks["graded"]) => graded.toSorted((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade));

/** The categories each popular show is in, by its id. */
export type Kinds = Record<number, string[]>;

const startsLike = (anime: Anime, other: Anime) => anime !== other && anime.title.startsWith(other.title);

/** The most popular shows, each only at its first season. */
export function popularOf(catalog: Record<string, SavedCategory>): Anime[] {
  const all = catalog.popular?.anime ?? [];
  return all.filter((anime) => !all.some((other) => startsLike(anime, other))).slice(0, 48);
}

/** What the landing page needs from the saved catalog, so the page doesn't carry all of it. */
export function forLanding(catalog: Record<string, SavedCategory>): { popular: Anime[]; genres: Genre[]; kinds: Kinds } {
  // Each cover shows up under one genre only, or the same few hits would be in all of them.
  // They're shown big, so it takes one with a big picture.
  const used = new Set<number>();
  const genres = GENRES.map((id) => {
    const anime = (catalog[id]?.anime ?? []).filter((one) => !used.has(one.id) && hasLarge(one.cover) && !MISFITS[id]?.includes(one.id)).slice(0, PER_GENRE);
    for (const one of anime) used.add(one.id);
    return { id, anime };
  });
  const shown = popularOf(catalog);
  const categories = Object.entries(catalog).filter(([id]) => id !== "popular");
  const kinds = Object.fromEntries(shown.map(({ id }) => [id, categories.filter(([, { anime }]) => anime.some((one) => one.id === id)).map(([name]) => name)]));
  return { popular: shown, genres, kinds };
}

/** Whether any of the four says something about what else someone may have seen. */
export const hasTaste = (four: Anime[], kinds: Kinds): boolean => four.some(({ id }) => (kinds[id]?.length ?? 0) > 0);

/**
 * What to grade next: popular shows in the same categories as the four, closest first.
 * A category few popular shows are in says more than one that most of them are in. The
 * divisive ones win a tie, and lead when there's nothing to go by.
 */
export function toGrade(popular: Anime[], four: Pick<Anime, "id">[], kinds: Kinds, most = TO_GRADE): Anime[] {
  const taken = new Set(four.map(({ id }) => id));
  const kindsOf = (id: number) => kinds[id] ?? [];
  const weight = (kind: string) => Math.log(popular.length / popular.filter(({ id }) => kindsOf(id).includes(kind)).length);
  const liked = new Map<string, number>();
  for (const { id } of four) for (const kind of kindsOf(id)) liked.set(kind, (liked.get(kind) ?? 0) + weight(kind));
  // Divided, or a show in many categories would be close to everything.
  const closeness = (id: number) => kindsOf(id).reduce((sum, kind) => sum + (liked.get(kind) ?? 0), 0) / Math.sqrt(kindsOf(id).length || 1);
  const rank = (id: number) => (DIVISIVE.includes(id) ? DIVISIVE.indexOf(id) : DIVISIVE.length);
  return popular
    .filter(({ id }) => !taken.has(id))
    .sort((a, b) => closeness(b.id) - closeness(a.id) || rank(a.id) - rank(b.id))
    .slice(0, most);
}

/** What someone has on Mt. Rushmore and graded, as the landing page shows it. */
export function picksOf(saved: Saved): Picks {
  const known = new Map(saved.seen.map((anime) => [nameOf(anime.id), anime]));
  const { four, grades, whole = {} } = restore(EMPTY, saved.board, [...known.keys()]);
  return {
    four: four.flatMap((name) => known.get(name) ?? []),
    graded: Object.entries(grades).flatMap(([name, grade]) => {
      const anime = known.get(name);
      return anime ? [{ anime, grade }] : [];
    }),
    whole,
  };
}

/** Lets a pick stand for its franchise, if it's still one of the four. */
export const withWhole = <P extends { four: (Anime | null)[]; whole: Picks["whole"] }>(picks: P, id: number, as: Whole): P =>
  picks.four.some((anime) => anime?.id === id) ? { ...picks, whole: { ...picks.whole, [nameOf(id)]: as } } : picks;

/** Saves the landing page's picks. What was taken off there leaves the list, and nothing else in it changes. */
export function savePicks(saved: Saved, { four, graded, whole: wholes }: Picks): Saved {
  const before = picksOf(saved);
  const all = [...four, ...graded.map(({ anime }) => anime)];
  const kept = new Set(all.map(({ id }) => id));
  const gone = new Set([...before.four, ...before.graded.map(({ anime }) => anime)].flatMap(({ id }) => (kept.has(id) ? [] : id)));
  const known = new Set(saved.seen.map(({ id }) => id));
  const seen = [...saved.seen.filter(({ id }) => !gone.has(id)), ...all.filter(({ id }) => !known.has(id))];

  const old = restore(EMPTY, saved.board, saved.seen.map(({ id }) => nameOf(id)));
  const only = <T,>(values: Record<string, T> | undefined, names: string[]) => Object.fromEntries(Object.entries(values ?? {}).filter(([name]) => names.includes(name)));
  const names = four.map(({ id }) => nameOf(id));
  const grades = Object.fromEntries(graded.map(({ anime, grade }) => [nameOf(anime.id), grade]));
  const whole = only(wholes, names);
  return {
    seen,
    watch: saved.watch.filter(({ id }) => !kept.has(id)),
    hidden: saved.hidden.filter(({ id }) => !kept.has(id)),
    manga: saved.manga,
    board: { four: names, grades, was: only(old.was, Object.keys(grades)), ...(Object.keys(whole).length > 0 && { whole }) },
  };
}
