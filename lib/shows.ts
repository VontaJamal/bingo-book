import list from "../data/anime_list.json";
import covers from "../data/covers.json";
import facts from "../data/shows.json";
import { type Board, type BoardShow, type Cover, restore, type ShowFacts, toBoard, toSlug, type Whole } from "./board";
import type { Anime } from "./catalog";
import { checked } from "./rankings";

export interface Show extends BoardShow {
  /** Its catalog id. Null for the franchises on the list, which are many anime. */
  id: number | null;
  /** The address of its page. */
  href: string;
  /** A whole franchise, not one series: every show and film counts. */
  isFranchise: boolean;
  /** Catalog ids of everything in the franchise. */
  includes: number[];
  /** Catalog ids of its other seasons, films and remakes. */
  related: number[];
  note: string | null;
  studio: string | null;
}

const COVERS: Record<string, Cover | undefined> = covers;
const FACTS: Record<string, ShowFacts | undefined> = facts;

export const SHOWS: Show[] = list.anime.map((show) => {
  const label = show.name.replace(" (franchise)", "");
  const related = FACTS[show.name]?.related.map(({ id }) => id) ?? [];
  return {
    name: show.name,
    label,
    id: label === show.name ? (COVERS[show.name]?.id ?? null) : null,
    href: `/show/${toSlug(show.name)}`,
    isFranchise: label !== show.name,
    includes: label === show.name ? [] : related,
    related,
    cover: COVERS[show.name] ?? null,
    note: ("note" in show && show.note) || null,
    studio: FACTS[show.name]?.studio ?? null,
  };
});

/** The anime that stands for a show. A whole franchise goes by its first series, because its cover can be from one of the films. */
export const mainOf = ({ id, includes, cover }: Pick<Show, "id" | "includes" | "cover">): number | null => id ?? includes[0] ?? cover?.id ?? null;

/** What an anime from the catalog is called on the board, where every name is used once. */
export const nameOf = (id: number): string => `anime-${id}`;

/** Older covers only come in one size. The ones with a bigger picture have an x at the start of the file name, like bx1535. */
export const hasLarge = (cover: string): boolean => /\/cover\/medium\/[a-z]x\d/.test(cover);

/** The catalog keeps the bigger picture at the same address, one folder over. */
export const toLarge = (cover: string): string => (hasLarge(cover) ? cover.replace("/cover/medium/", "/cover/large/") : cover);

/** Someone's all-time favorite, under the franchise's name and cover when it's for all of it. Null when they haven't picked one. */
export function favoriteOf(shows: Show[], { favorite, four }: Board): { show: Show; why: string | null } | null {
  const show = favorite && shows.find(({ name }) => name === favorite.name);
  if (!show) return null;
  return { show: four.includes(show.name) ? show : standing(show, favorite.whole), why: favorite.why ?? null };
}

/** An anime picked from the catalog, as a show for the board. */
export const toShow = ({ id, title, cover, color }: Anime): Show => ({
  name: nameOf(id),
  label: title,
  id,
  href: `/anime?id=${id}`,
  isFranchise: false,
  includes: [],
  related: [],
  cover: { id, title, large: cover, extraLarge: toLarge(cover), color },
  note: null,
  studio: null,
});

/** A show the way it is on Mt. Rushmore. When it stands for its franchise, it carries that name and cover. */
export const standing = (show: Show, whole: Whole | undefined): Show =>
  whole ? { ...show, label: whole.label, isFranchise: true, includes: whole.ids, cover: whole.cover ?? show.cover } : show;

export const factsFor = (name: string): ShowFacts | null => FACTS[name] ?? null;
export const START: Board = toBoard(checked(list));

/** Everything someone has, from what they saved. Shows that stand for a franchise carry its name and cover, and the ones they took out are left out. */
export function collect(listed: Show[], start: Board, saved: { board: unknown; seen: Anime[] }): { shows: Show[]; board: Board } {
  const { out } = restore(start, saved.board);
  const kept = listed.filter(({ name }) => !out?.[name]);
  const onList = new Set(kept.map(({ id }) => id));
  const added = saved.seen.filter(({ id }) => !onList.has(id));
  const board = restore(start, saved.board, added.map(({ id }) => nameOf(id)));
  return { shows: [...kept, ...added.map(toShow)].map((show) => standing(show, board.whole?.[show.name])), board };
}
