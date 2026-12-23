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
}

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
