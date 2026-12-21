import list from "../data/anime_list.json";
import covers from "../data/covers.json";
import facts from "../data/shows.json";
import { type Board, type BoardShow, type Cover, type ShowFacts, toBoard, toSlug } from "./board";

export interface Show extends BoardShow {
  slug: string;
  /** A whole franchise, not one series: every show and film counts. */
  isFranchise: boolean;
  note: string | null;
  studio: string | null;
}

const COVERS: Record<string, Cover | undefined> = covers;
const FACTS: Record<string, ShowFacts | undefined> = facts;

export const SHOWS: Show[] = list.anime.map((show) => {
  const label = show.name.replace(" (franchise)", "");
  return {
    name: show.name,
    label,
    slug: toSlug(show.name),
    isFranchise: label !== show.name,
    cover: COVERS[show.name] ?? null,
    note: ("note" in show && show.note) || null,
    studio: FACTS[show.name]?.studio ?? null,
  };
});

export const factsFor = (name: string): ShowFacts | null => FACTS[name] ?? null;
export const START: Board = toBoard(list);
