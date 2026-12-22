import type { Anime } from "../catalog";
import type { Kind } from "./kind";

/** One piece of news, from any kind of source. */
export interface Story {
  /** Its address, which is also what tells it apart. */
  href: string;
  /** The name of the source, as people know it. */
  source: string;
  title: string;
  /** A line or two in plain text. */
  summary: string | null;
  picture: string | null;
  /** When it came out, in milliseconds. */
  at: number;
  /** What the source filed it under. Often the names of shows. */
  topics: string[];
}

/** An anime that isn't out yet, and isn't a sequel. */
export interface Upcoming {
  anime: Anime;
  genres: string[];
}

/** A story of a kind people come for, with what it's about. */
export interface News extends Story {
  kind: Kind;
  /** The well-known shows in its headline. */
  names: string[];
  coming: Upcoming | null;
}
