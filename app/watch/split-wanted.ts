import type { Anime } from "../../lib/catalog";
import { bySoonest, guessComing, type Release } from "../../lib/watching";
import type { useEpisodes } from "./use-episodes";

/** Splits what someone hasn't started into what they can start now and what isn't out yet, soonest first. A show changes sides by itself when it comes out. */
export function splitWanted<One extends Anime>(wanted: One[], episodesOf: ReturnType<typeof useEpisodes>): { upNext: One[]; upcoming: { anime: One; coming: Release }[] } {
  const all = wanted.map((anime) => {
    const known = episodesOf(anime.id);
    return { anime, coming: known ? known.coming : guessComing(anime) };
  });
  return {
    upNext: all.filter(({ coming }) => !coming).map(({ anime }) => anime),
    upcoming: all.flatMap(({ anime, coming }) => (coming ? [{ anime, coming }] : [])).sort((a, b) => bySoonest(a.coming, b.coming)),
  };
}
