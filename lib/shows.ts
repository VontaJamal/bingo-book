import list from "../data/anime_list.json";
import covers from "../data/covers.json";
import facts from "../data/shows.json";
import { type Board, type BoardShow, type Cover, type ShowFacts, toBoard, toSlug } from "./board";
import type { Anime } from "./catalog";
import { checked } from "./rankings";

export interface Show extends BoardShow {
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
    href: `/show/${toSlug(show.name)}`,
    isFranchise: label !== show.name,
    includes: label === show.name ? [] : related,
    related,
    cover: COVERS[show.name] ?? null,
    note: ("note" in show && show.note) || null,
    studio: FACTS[show.name]?.studio ?? null,
  };
});

/** What an anime from the catalog is called on the board, where every name is used once. */
export const nameOf = (id: number): string => `anime-${id}`;

/** An anime picked from the catalog, as a show for the board. */
export const toShow = ({ id, title, cover, color }: Anime): Show => ({
  name: nameOf(id),
  label: title,
  href: `/anime?id=${id}`,
  isFranchise: false,
  includes: [],
  related: [],
  // The catalog keeps the bigger picture at the same address, one folder over.
  cover: { id, title, large: cover, extraLarge: cover.replace("/cover/medium/", "/cover/large/"), color },
  note: null,
  studio: null,
});

export const factsFor = (name: string): ShowFacts | null => FACTS[name] ?? null;
export const START: Board = toBoard(checked(list));
