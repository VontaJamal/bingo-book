/**
 * Saves the first pages of every category to data/catalog.json, so the site opens
 * with shows on screen. Run it now and then to pick up new anime: `npm run catalog`.
 */
import { writeFile } from "node:fs/promises";
import { addPage, type Anime, CATEGORIES, CatalogBusyError, fetchPage, type SavedCategory } from "../lib/catalog.ts";

const PAGES = 2;
const PAUSE_SECONDS = 2.5; // AniList allows 30 requests a minute

const sleep = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function fetchPatiently(...args: Parameters<typeof fetchPage>) {
  for (;;) {
    try {
      return await fetchPage(...args);
    } catch (error) {
      if (!(error instanceof CatalogBusyError)) throw error;
      console.log(`Busy. Waiting ${error.retryAfterSeconds} seconds.`);
      await sleep(error.retryAfterSeconds);
    }
  }
}

const saved: Record<string, SavedCategory> = {};
for (const { id, name } of CATEGORIES) {
  let anime: Anime[] = [];
  let hasMore = true;
  let page = 0;
  while (page < PAGES && hasMore) {
    page += 1;
    const next = await fetchPatiently({ category: id }, page);
    anime = addPage(anime, next.anime, { category: id });
    hasMore = next.hasMore;
    await sleep(PAUSE_SECONDS);
  }
  if (anime.length === 0) throw new Error(`${name} came back empty`);
  saved[id] = { anime, page, hasMore };
  console.log(`${name}: ${anime.length} shows`);
}

await writeFile(new URL("../data/catalog.json", import.meta.url), `${JSON.stringify(saved, null, 1)}\n`);
