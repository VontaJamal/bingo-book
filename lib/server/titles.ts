import catalog from "../../data/catalog.json";
import covers from "../../data/covers.json";
import rows from "../../data/rows.json";
import seasons from "../../data/seasons.json";
import facts from "../../data/shows.json";
import { CatalogBusyError, fetchTitles, MOST_TITLES } from "../catalog";
import type { Saved } from "../saved-data";
import type { SavedSeason } from "../seasons";
import { clean, idsIn, type TitleOf } from "../titles";

const WAIT_MS = 2_500;
/** After AniList didn't answer, so it isn't asked again on every visit. */
const REST_MS = 30_000;
/** AniList takes 30 questions a minute, for everyone together. The rest gets its turn on the next visit. */
const MOST_QUESTIONS = 5;
const MOST_KEPT = 30_000;

const KNOWN = new Map<number, string>([
  ...Object.values(facts).flatMap(({ related }) => related.map(({ id, title }) => [id, title] as const)),
  ...(seasons as unknown as SavedSeason[][]).flat().map(([id, title]) => [id, title] as const),
  ...Object.values(covers).map(({ id, title }) => [id, title] as const),
  ...Object.values(rows.anime).map(({ id, title }) => [id, title] as const),
  ...Object.values(catalog).flatMap(({ anime }) => anime.map(({ id, title }) => [id, title] as const)),
]);

/** What AniList has said, until the server starts again. Null for an id it doesn't have. */
const asked = new Map<number, string | null>();
let restsUntil = 0;

export const titleOf: TitleOf = (id) => KNOWN.get(id) ?? asked.get(id) ?? undefined;

/** Asks the catalog what these are called, if that isn't known yet. When it doesn't answer, `titleOf` has nothing for them. */
export async function learn(ids: number[]): Promise<void> {
  if (Date.now() < restsUntil) return;
  const missing = [...new Set(ids)].filter((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31 && !KNOWN.has(id) && !asked.has(id)).slice(0, MOST_QUESTIONS * MOST_TITLES);
  if (missing.length === 0) return;
  if (asked.size > MOST_KEPT) asked.clear();
  const pages = Array.from({ length: Math.ceil(missing.length / MOST_TITLES) }, (_, i) => missing.slice(i * MOST_TITLES, (i + 1) * MOST_TITLES));
  await Promise.all(pages.map(async (page) => {
    try {
      const found = await fetchTitles(page, AbortSignal.timeout(WAIT_MS));
      for (const id of page) asked.set(id, found.get(id) ?? null);
    } catch (error) {
      restsUntil = Date.now() + (error instanceof CatalogBusyError ? error.retryAfterSeconds * 1000 : REST_MS);
      console.error("Titles:", error);
    }
  }));
}

/** What these people saved, the way others may see it: with the catalog's titles, whatever their browsers sent. */
export async function forOthers(all: Pick<Saved, "board" | "seen" | "watch">[]): Promise<Saved[]> {
  await learn(all.flatMap((one) => idsIn(one, titleOf)));
  return all.map((one) => clean(one, titleOf));
}
