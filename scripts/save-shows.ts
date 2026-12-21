/**
 * Saves what each show's own page needs to data/shows.json, for every show with a
 * cover in data/covers.json. Run it after `npm run covers`: `npm run shows`.
 */
import { readFile, writeFile } from "node:fs/promises";
import type { Cover, ShowFacts } from "../lib/board.ts";

const PER_PAGE = 50;
const PAUSE_MS = 3000; // AniList allows 30 requests a minute
const RELATED = new Set(["PREQUEL", "SEQUEL", "PARENT", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE"]);

interface Entry {
  id: number;
  type: string;
  format: string | null;
  title: { english: string | null; romaji: string | null };
  startDate: { year: number | null };
  coverImage: { large: string };
}

interface Media extends Entry {
  episodes: number | null;
  genres: string[];
  bannerImage: string | null;
  studios: { nodes: { name: string }[] };
  relations: { edges: { relationType: string; node: Entry }[] };
}

const ENTRY = "fragment entry on Media { id type format title { english romaji } startDate { year } coverImage { large } }";
const SHOWS = `query ($ids: [Int], $page: Int) {
  Page(page: $page, perPage: ${PER_PAGE}) {
    media(id_in: $ids, type: ANIME) {
      ...entry
      episodes genres bannerImage
      studios(isMain: true) { nodes { name } }
      relations { edges { relationType(version: 2) node { ...entry } } }
    }
  }
} ${ENTRY}`;
const FRANCHISE = `query ($search: String) {
  Page(perPage: ${PER_PAGE}) { media(search: $search, type: ANIME, isAdult: false, format_in: [TV, MOVIE]) { ...entry } }
} ${ENTRY}`;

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

const FORMATS: Record<string, string> = {
  TV: "TV series", TV_SHORT: "TV shorts", MOVIE: "Movie", OVA: "OVA", ONA: "Web series", SPECIAL: "Special",
};
const toFormat = (format: string | null) => (format ? (FORMATS[format] ?? null) : null);

const toRelated = (entries: Entry[]): ShowFacts["related"] =>
  [...new Map(entries.map((entry) => [entry.id, entry])).values()]
    .sort((a, b) => (a.startDate.year ?? 9999) - (b.startDate.year ?? 9999))
    .map((entry) => ({
      id: entry.id,
      title: entry.title.english ?? entry.title.romaji ?? "Untitled",
      year: entry.startDate.year,
      format: toFormat(entry.format),
      cover: entry.coverImage.large,
    }));

const relationsOf = (media: Media): Entry[] =>
  media.relations.edges
    .filter(({ relationType, node }) => RELATED.has(relationType) && node.type === "ANIME" && toFormat(node.format))
    .map(({ node }) => node);

/** Every series and film with the franchise's name. Search misses some, so their relations fill the gaps. */
async function findFranchise(base: string): Promise<Media[]> {
  const belongs = (entry: Entry) =>
    (entry.format === "TV" || entry.format === "MOVIE") &&
    `${entry.title.english} ${entry.title.romaji}`.toLowerCase().includes(base.toLowerCase());
  const byId = (ids: number[]) => ask<Media>(SHOWS, { ids, page: 1 });

  const hits = await byId((await ask<Entry>(FRANCHISE, { search: base })).filter(belongs).map(({ id }) => id));
  const known = new Set(hits.map(({ id }) => id));
  const missed = [...new Set(hits.flatMap(relationsOf).filter(belongs).map(({ id }) => id))].filter((id) => !known.has(id));
  return missed.length > 0 ? [...hits, ...(await byId(missed))] : hits;
}

/** The genres at least half of a franchise shares. */
function commonGenres(entries: Media[]): string[] {
  const counts = new Map<string, number>();
  for (const genre of entries.flatMap(({ genres }) => genres)) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  return [...counts].filter(([, count]) => count * 2 >= entries.length).sort((a, b) => b[1] - a[1]).map(([genre]) => genre);
}

const covers = JSON.parse(await readFile(file("covers.json"), "utf8")) as Record<string, Cover>;
const ids = Object.values(covers).map((cover) => cover.id);
const found = new Map<number, Media>();
for (let page = 0; page * PER_PAGE < ids.length; page += 1) {
  const batch = ids.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  for (const media of await ask<Media>(SHOWS, { ids: batch, page: 1 })) found.set(media.id, media);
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
  const related = franchise ?? relationsOf(media);

  shows[name] = {
    year: media.startDate.year,
    episodes: media.episodes,
    format: toFormat(media.format),
    studio: media.studios.nodes[0]?.name ?? null,
    genres: franchise ? commonGenres(franchise) : media.genres,
    banner: media.bannerImage,
    related: toRelated(related),
  };
  console.log(`${name}: ${shows[name].related.length} related`);
}

await writeFile(file("shows.json"), `${JSON.stringify(shows, null, 1)}\n`);
console.log(`\n${Object.keys(shows).length} of ${ids.length} saved`);
