import catalog from "../../data/catalog.json";
import rows from "../../data/rows.json";
import type { Anime, SavedCategory, SavedRows } from "../../lib/catalog";
import type { ClubShow } from "../../lib/club";
import { ONE_SEASON } from "../../lib/one-season";

const saved = new Map<number, Anime>([
  ...Object.values((rows as unknown as SavedRows).anime),
  ...Object.values(catalog as Record<string, SavedCategory>).flatMap(({ anime }) => anime),
].map((one) => [one.id, one]));

/** Only for pages the server makes: it loads the whole catalog. */
export const SHORT_SHOWS: ClubShow[] = ONE_SEASON.flatMap(([id, episodes]) => {
  const anime = saved.get(id);
  return anime ? [{ id, title: anime.title, cover: anime.cover, color: anime.color, episodes }] : [];
});
