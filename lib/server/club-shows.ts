import catalog from "../../data/catalog.json";
import rows from "../../data/rows.json";
import seasons from "../../data/seasons.json";
import { type Anime, fetchForClub, type SavedCategory, type SavedRows } from "../catalog";
import { type ClubShow, sayChapters } from "../club";
import { outIn, readShow, type SavedSeason, sayPart, type SeasonedShow, sumEpisodes } from "../seasons";
import { toCover } from "../titles";
import { dayOf } from "../watching";

const WAIT_MS = 4_000;
const MOST_KEPT = 5_000;

const saved = new Map<number, Anime>([
  ...Object.values((rows as unknown as SavedRows).anime),
  ...Object.values(catalog as Record<string, SavedCategory>).flatMap(({ anime }) => anime),
].map((one) => [one.id, one]));

/** What the catalog has about a show, before a club picks which seasons or chapters. */
export type Found = Omit<ClubShow, "isManga" | "isWhole" | "upTo" | "says">;
/** With what else it's called, to find it by. */
export type Named = Found & { names: string };
const toFound = ({ id, title, cover, color }: Anime, episodes: number | null): Found => ({ id, title, cover, color, episodes });

/** The shows with more than one season, by the id of each of those. Only the ones a club asks about are read, because reading all of them takes most of the time a request gets. */
const savedBy = new Map((seasons as unknown as SavedSeason[][]).flatMap((show) => show.map(([id]) => [id, show] as const)));
function seasonedOf(id: number): SeasonedShow | undefined {
  const show = savedBy.get(id);
  return show && readShow(show, dayOf(new Date()));
}

/** All the seasons of the show an anime is part of, or only itself. */
export const seasonIds = (id: number): number[] => seasonedOf(id)?.seasons.map((season) => season.id) ?? [id];

/** Whether a club can watch every season of a show under this id: only under the first one's, because that's the show's own entry in the rankings. */
export function canBeWhole(id: number): boolean {
  const show = seasonedOf(id);
  return !!show && show.seasons[0]!.id === id && outIn(show).length > 1;
}

/** A manga with the chapters the club is reading, in words. */
export const withChapters = (found: Found, upTo: number | null): ClubShow => ({ ...found, isManga: true, isWhole: false, upTo, episodes: upTo ?? found.episodes, says: sayChapters(found.title, upTo) });

/** The last chapter to read, or null when that's all of them. */
export const chaptersIn = ({ episodes }: Found, upTo: number | null): number | null => (upTo !== null && episodes !== null && upTo >= episodes ? null : upTo);

/** A show with the season the club is watching, in words. */
export function withPart(found: Found, isWhole: boolean): ClubShow {
  const show = seasonedOf(found.id);
  const anime = { ...found, isManga: false, upTo: null };
  if (!show) return { ...anime, isWhole: false, says: found.title };
  return { ...anime, isWhole, episodes: isWhole ? sumEpisodes(outIn(show)) : found.episodes, says: sayPart(show, found.id, isWhole) };
}

/** What the catalog has said, until the server starts again. */
const known = { anime: new Map<number, Named>(), manga: new Map<number, Named>() };

/** What the catalog says about an anime, or a manga. Null when it has none by that id, when it's for adults, or when it can't be asked right now. */
export async function findShow(id: number, isManga: boolean): Promise<Named | null> {
  const kept = known[isManga ? "manga" : "anime"];
  const before = kept.get(id);
  if (before) return before;
  try {
    const found = await fetchForClub(id, isManga, AbortSignal.timeout(WAIT_MS));
    if (!found) return null;
    const show = { ...found, cover: toCover(found.cover) };
    if (kept.size < MOST_KEPT) kept.set(id, show);
    return show;
  } catch (error) {
    console.error("Club show:", error);
    // No manga is saved here. They all have another number than the anime.
    const anime = saved.get(id);
    const season = seasonedOf(id)?.seasons.find((one) => one.id === id);
    const show = season ? toFound(season, season.episodes) : anime ? toFound(anime, null) : null;
    return show && { ...show, names: "" };
  }
}
