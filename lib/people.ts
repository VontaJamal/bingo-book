import type { Board } from "./board";
import type { Anime } from "./catalog";
import { fromRow } from "./saved-data";
import { collect, type Show } from "./shows";

/** Someone on the People page. */
export interface Person {
  name: string;
  handle: string;
  isMe: boolean;
  four: Pick<Show, "name" | "label" | "cover">[];
  graded: number;
  /** The last show they started, when there is one. */
  watching: string | null;
  /** Why they're shown, on a list that isn't just everyone. */
  why: string | null;
}

/** Someone who has a show, and where they put it. The places are the ones in lib/alike.ts. */
export interface Who {
  name: string;
  handle: string;
  place: number;
}

/** A show and how many people have it on Mt. Rushmore. */
export interface TopShow {
  anime: number;
  label: string;
  cover: string | null;
  count: number;
}

const MOST_IDS = 200;

/** Reads catalog ids from an address: "20,1735". A franchise is all of its parts. */
export const toIds = (typed: unknown): number[] =>
  typeof typed === "string"
    ? [...new Set(typed.split(",").filter((id) => /^\d{1,9}$/.test(id)).map(Number))].slice(0, MOST_IDS)
    : [];

/** What someone looked for: short, and without the spaces around it. */
export const toSearch = (typed: unknown): string => (typeof typed === "string" ? typed.trim().slice(0, 40) : "");

/** Matches the text as it is. In a LIKE, % and _ stand for anything. */
export const toPattern = (search: string): string => `%${search.replace(/[\\%_]/g, "\\$&")}%`;

/** Mt. Rushmore the way its owner set it up, with franchises under their own name and cover. */
export function fourOf(listed: Show[], start: Board, saved: { board: unknown; seen: unknown }): { four: Person["four"]; graded: number } {
  const { board: savedBoard, seen } = fromRow({ ...saved, watch: [] });
  const { shows, board } = collect(listed, start, { board: savedBoard, seen: (seen ?? []) as Anime[] });
  const byName = new Map(shows.map((show) => [show.name, show]));
  return {
    four: board.four.flatMap((one) => byName.get(one) ?? []).map(({ name, label, cover }) => ({ name, label, cover })),
    graded: Object.keys(board.grades).length + board.four.length,
  };
}
