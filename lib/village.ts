import type { Board } from "./board";
import type { Anime } from "./catalog";
import { fromRow } from "./saved-data";
import { collect, favoriteOf, mainOf, type Show } from "./shows";

/** Someone in the Village. */
export interface Person {
  name: string;
  handle: string;
  isMe: boolean;
  four: (Pick<Show, "name" | "label" | "cover" | "isFranchise"> & {
    /** The anime its cover opens. For a franchise, its first series. */
    anime: number | null;
  })[];
  /** Their one favorite, and why, when they picked one. */
  favorite: { label: string; isFranchise: boolean; why: string | null } | null;
  graded: number;
  /** The last show they started, when there is one. */
  watching: string | null;
  /** Why they're shown to the one who's looking, when that's for their taste. */
  why: string | null;
  /** Where they put the show the list is about, when it's about one. The places are the ones in lib/alike.ts. */
  place: number | null;
}

/** Someone who likes a show, and where they put it. The places are the ones in lib/alike.ts. */
export interface Who {
  name: string;
  handle: string;
  place: number;
}

/** A show and how many people like it. */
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

/** What an ID is made of: no letters and numbers that look alike. The database makes them, with "new_code" in prisma/migrations. */
const CODE = /^[B-DF-HJKMNP-TV-XZ25-9]{5}$/;

/** Who an ID belongs to, or why it doesn't open a profile. */
export type Found = { handle: string } | { problem: string };

/** Reads an ID however it was typed or pasted: "k7m2q" or "ID: K7M-2Q". Null when it can't be one. */
export function toCode(typed: string): string | null {
  const code = typed.normalize("NFKC").toUpperCase().replace(/^\s*ID\b/, "").replace(/[^A-Z\d]/g, "");
  return CODE.test(code) ? code : null;
}

/** Mt. Rushmore and the favorite the way their owner set them up, with franchises under their own name and cover. */
export function fourOf(listed: Show[], start: Board, saved: { board: unknown; seen: unknown }): Pick<Person, "four" | "favorite" | "graded"> {
  const { board: savedBoard, seen } = fromRow({ ...saved, watch: [] });
  const { shows, board } = collect(listed, start, { board: savedBoard, seen: (seen ?? []) as Anime[] });
  const byName = new Map(shows.map((show) => [show.name, show]));
  const favorite = favoriteOf(shows, board);
  return {
    favorite: favorite && { label: favorite.show.label, isFranchise: favorite.show.isFranchise, why: favorite.why },
    four: board.four.flatMap((one) => byName.get(one) ?? []).map((show) => ({ name: show.name, label: show.label, cover: show.cover, isFranchise: show.isFranchise, anime: mainOf(show) })),
    graded: Object.keys(board.grades).length + board.four.length,
  };
}
