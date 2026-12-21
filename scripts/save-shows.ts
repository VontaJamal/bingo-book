/**
 * Saves what each show's own page needs to data/shows.json, for every show with a
 * cover in data/covers.json. Run it after `npm run covers`: `npm run shows`.
 */
import { readFile, writeFile } from "node:fs/promises";
import type { Cover, ShowFacts } from "../lib/board.ts";
import { type CatalogEntry, type CatalogFacts, FACTS_FIELDS, relationsOf, toFacts } from "../lib/catalog.ts";

const PER_PAGE = 50;
const PAUSE_MS = 3000; // AniList allows 30 requests a minute

const SHOWS = `query ($ids: [Int], $page: Int) {
  Page(page: $page, perPage: ${PER_PAGE}) { media(id_in: $ids, type: ANIME) { ${FACTS_FIELDS} } }
}`;
const FRANCHISE = `query ($search: String) {
  Page(perPage: ${PER_PAGE}) {
    media(search: $search, type: ANIME, isAdult: false, format_in: [TV, MOVIE]) { id format title { english romaji } }
  }
}`;

const file = (name: string) => new URL(`../data/${name}`, import.meta.url);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask<M>(query: string, variables: Record<string, unknown>): Promise<M[]> {
  for (;;) {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    if (response.status === 429) {
      await sleep((Number(response.headers.get("Retry-After")) || 60) * 1000);
      continue;
    }
    if (!response.ok) throw new Error(`AniList answered ${response.status}: ${await response.text()}`);
    await sleep(PAUSE_MS);
    return ((await response.json()) as { data: { Page: { media: M[] } } }).data.Page.media;
  }
}

/** Every series and film with the franchise's name. Search misses some, so their relations fill the gaps. */
async function findFranchise(base: string): Promise<CatalogFacts[]> {
  const belongs = (entry: CatalogEntry) =>
    (entry.format === "TV" || entry.format === "MOVIE") &&
    `${entry.title.english} ${entry.title.romaji}`.toLowerCase().includes(base.toLowerCase());
  const byId = (ids: number[]) => ask<CatalogFacts>(SHOWS, { ids, page: 1 });

  const hits = await byId((await ask<CatalogEntry>(FRANCHISE, { search: base })).filter(belongs).map(({ id }) => id));
  const known = new Set(hits.map(({ id }) => id));
  const missed = [...new Set(hits.flatMap(relationsOf).filter(belongs).map(({ id }) => id))].filter((id) => !known.has(id));
  return missed.length > 0 ? [...hits, ...(await byId(missed))] : hits;
}

/** The genres at least half of a franchise shares. */
function commonGenres(entries: CatalogFacts[]): string[] {
  const counts = new Map<string, number>();
  for (const genre of entries.flatMap(({ genres }) => genres)) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  return [...counts].filter(([, count]) => count * 2 >= entries.length).sort((a, b) => b[1] - a[1]).map(([genre]) => genre);
}

const covers = JSON.parse(await readFile(file("covers.json"), "utf8")) as Record<string, Cover>;
const ids = Object.values(covers).map((cover) => cover.id);
const found = new Map<number, CatalogFacts>();
for (let page = 0; page * PER_PAGE < ids.length; page += 1) {
  const batch = ids.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  for (const media of await ask<CatalogFacts>(SHOWS, { ids: batch, page: 1 })) found.set(media.id, media);
}

const shows: Record<string, ShowFacts> = {};
for (const [name, { id }] of Object.entries(covers)) {
  const media = found.get(id);
  if (!media) {
    console.log(`${name}: nothing came back for ${id}`);
    continue;
  }
  const base = name.replace(" (franchise)", "");
  const franchise = base === name ? null : await findFranchise(base);
  shows[name] = franchise
    ? { ...toFacts(media, franchise), genres: commonGenres(franchise) }
    : toFacts(media);
  console.log(`${name}: ${shows[name].related.length} related`);
}

await writeFile(file("shows.json"), `${JSON.stringify(shows, null, 1)}\n`);
console.log(`\n${Object.keys(shows).length} of ${ids.length} saved`);
