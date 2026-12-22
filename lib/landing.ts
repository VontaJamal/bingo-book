import { EMPTY, move } from "./board";
import type { Anime, SavedCategory } from "./catalog";
import type { Grade } from "./rankings";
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
}

const startsLike = (anime: Anime, other: Anime) => anime !== other && anime.title.startsWith(other.title);

/** What the landing page needs from the saved catalog, so the page doesn't carry all of it. */
export function forLanding(catalog: Record<string, SavedCategory>): { popular: Anime[]; genres: Genre[] } {
  const all = catalog.popular?.anime ?? [];
  const popular = all.filter((anime) => !all.some((other) => startsLike(anime, other)));
  // Each cover shows up under one genre only, or the same few hits would be in all of them.
  // They're shown big, so it takes one with a big picture.
  const used = new Set<number>();
  const genres = GENRES.map((id) => {
    const anime = (catalog[id]?.anime ?? []).filter((one) => !used.has(one.id) && hasLarge(one.cover) && !MISFITS[id]?.includes(one.id)).slice(0, PER_GENRE);
    for (const one of anime) used.add(one.id);
    return { id, anime };
  });
  return { popular: popular.slice(0, 48), genres };
}

/** What to grade next: the divisive ones, without anything in the four. */
export function toGrade(popular: Anime[], four: Anime[]): Anime[] {
  const taken = new Set(four.map(({ id }) => id));
  const rank = (id: number) => (DIVISIVE.includes(id) ? DIVISIVE.indexOf(id) : DIVISIVE.length);
  return popular
    .filter(({ id }) => !taken.has(id))
    .sort((a, b) => rank(a.id) - rank(b.id))
    .slice(0, TO_GRADE);
}

/** Whether there's anything in this browser worth showing instead of the landing page. */
export const hasSomething = ({ board, seen, watch }: Saved): boolean =>
  seen.length > 0 || watch.length > 0 || (!!board && (board.four.length > 0 || Object.keys(board.grades).length > 0));

/** Adds what someone picked on the landing page to what they have. It never replaces a pick or a grade from before. */
export function withPicks(saved: Saved, { four, graded }: Picks): Saved {
  let board = saved.board ?? EMPTY;
  for (const { id } of four) {
    const name = nameOf(id);
    if (!board.four.includes(name) && board.four.length < 4) board = move(board, name, { four: board.four.length });
  }
  for (const { anime, grade } of graded) {
    const name = nameOf(anime.id);
    if (!board.four.includes(name) && !board.grades[name]) board = move(board, name, { grade });
  }
  const known = new Set(saved.seen.map(({ id }) => id));
  const added = [...four, ...graded.map(({ anime }) => anime)].filter(({ id }) => !known.has(id) && known.add(id));
  return { ...saved, board, seen: [...saved.seen, ...added] };
}
