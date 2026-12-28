import catalog from "../../data/catalog.json";
import rows from "../../data/rows.json";
import { type Anime, fetchForClub, type SavedCategory, type SavedRows } from "../catalog";
import type { ClubShow } from "../club";
import { ONE_SEASON } from "../one-season";
import { toCover } from "../titles";

const WAIT_MS = 4_000;
const MOST_KEPT = 5_000;

const saved = new Map<number, Anime>([
  ...Object.values((rows as unknown as SavedRows).anime),
  ...Object.values(catalog as Record<string, SavedCategory>).flatMap(({ anime }) => anime),
].map((one) => [one.id, one]));

const toShow = ({ id, title, cover, color }: Anime, episodes: number | null): ClubShow => ({ id, title, cover, color, episodes });

/** Shows that are one whole season, to start with. */
export const SHORT_SHOWS: ClubShow[] = ONE_SEASON.flatMap(([id, episodes]) => {
  const anime = saved.get(id);
  return anime ? [toShow(anime, episodes)] : [];
});

/** What's known for sure, until the server starts again. */
const known = new Map(SHORT_SHOWS.map((show) => [show.id, show]));

/** What the catalog says about an anime. Null when it has none by that id, when it's for adults, or when it can't be asked right now. */
export async function findShow(id: number): Promise<ClubShow | null> {
  const before = known.get(id);
  if (before) return before;
  try {
    const found = await fetchForClub(id, AbortSignal.timeout(WAIT_MS));
    if (!found) return null;
    const show = { ...found, cover: toCover(found.cover) };
    if (known.size < MOST_KEPT) known.set(id, show);
    return show;
  } catch (error) {
    console.error("Club show:", error);
    const anime = saved.get(id);
    return anime ? toShow(anime, null) : null;
  }
}
