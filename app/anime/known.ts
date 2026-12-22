import type { Anime } from "../../lib/catalog";

const known = new Map<number, Anime>();

/** Keeps an anime that's about to be opened, so its page has a cover and a title right away. */
export const remember = (anime: Anime) => void known.set(anime.id, anime);

export const recall = (id: number): Anime | undefined => known.get(id);
