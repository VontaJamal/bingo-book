/**
 * Saves the first pages of every category to data/catalog.json, so the site opens
 * with shows on screen. Run it now and then to pick up new anime: `npm run catalog`.
 * With names after it, only those change: `npm run catalog -- swords isekai`.
 */
import { readFile, writeFile } from "node:fs/promises";
import { addPage, ALSO, type Anime, CATEGORIES, CatalogBusyError, fetchByIds, fetchPage, type SavedCategory } from "../lib/catalog.ts";

const PAGES = 2;
const PAUSE_SECONDS = 2.5; // AniList allows 30 requests a minute

const sleep = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function patiently<T>(request: () => Promise<T>): Promise<T> {
  for (;;) {
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof CatalogBusyError)) throw error;
      console.log(`Busy. Waiting ${error.retryAfterSeconds} seconds.`);
      await sleep(error.retryAfterSeconds);
    }
  }
}

/** Puts the shows added by hand where they belong between the others, which are most popular first. */
async function withAlso(anime: Anime[], also: number[]): Promise<Anime[]> {
  // The catalog sorts 50 at a time. The ones after that are less popular than all of these.
  const top = new Set([...also, ...anime.slice(0, 50 - also.length).map(({ id }) => id)]);
  const sorted = await patiently(() => fetchByIds([...top]));
  return [...sorted, ...anime.filter(({ id }) => !top.has(id))];
}

const FILE = new URL("../data/catalog.json", import.meta.url);
const asked = process.argv.slice(2);
const saved: Record<string, SavedCategory> = asked.length > 0 ? JSON.parse(await readFile(FILE, "utf8")) : {};
for (const { id, name } of CATEGORIES.filter((category) => asked.length === 0 || asked.includes(category.id))) {
  let anime: Anime[] = [];
  let hasMore = true;
  let page = 0;
  while (page < PAGES && hasMore) {
    page += 1;
    const next = await patiently(() => fetchPage({ category: id }, page));
    anime = addPage(anime, next.anime, { category: id });
    hasMore = next.hasMore;
    await sleep(PAUSE_SECONDS);
  }
  const also = ALSO[id];
  if (also) anime = await withAlso(anime, also);
  if (anime.length === 0) throw new Error(`${name} came back empty`);
  saved[id] = { anime, page, hasMore };
  console.log(`${name}: ${anime.length} shows`);
}

await writeFile(FILE, `${JSON.stringify(saved, null, 1)}\n`);
