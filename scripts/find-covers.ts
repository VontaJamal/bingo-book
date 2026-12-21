/**
 * Looks up every show in data/anime_list.json on AniList and writes its cover to
 * data/covers.json. Run it again after adding shows: `npm run covers`.
 * Check the printed list, and fix a wrong match by adding it to SEARCH_FOR.
 */
import { readFile, writeFile } from "node:fs/promises";

const BATCH = 10;
const PAUSE_MS = 2500; // AniList allows 30 requests a minute

/** Shows that AniList knows by another name. */
const SEARCH_FOR: Record<string, string> = {
  "The Legend of Sinbad": "Magi: Adventure of Sinbad",
};

interface Media {
  id: number;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string; extraLarge: string; color: string | null };
}

const file = (name: string) => new URL(`../data/${name}`, import.meta.url);
const list = JSON.parse(await readFile(file("anime_list.json"), "utf8")) as { anime: { name: string }[] };
const names = list.anime.map((show) => show.name);
const covers: Record<string, unknown> = {};

for (let start = 0; start < names.length; start += BATCH) {
  if (start > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  const batch = names.slice(start, start + BATCH);
  const variables = Object.fromEntries(
    batch.map((name, i) => [`s${i}`, SEARCH_FOR[name] ?? name.replace(" (franchise)", "")]),
  );
  const query = `query (${batch.map((_, i) => `$s${i}: String`).join(", ")}) {
    ${batch.map((_, i) => `r${i}: Page(perPage: 1) { media(search: $s${i}, type: ANIME, sort: SEARCH_MATCH) { ...show } }`).join("\n")}
  }
  fragment show on Media { id title { english romaji } coverImage { large extraLarge color } }`;

  const response = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`AniList answered ${response.status}: ${await response.text()}`);
  const { data } = (await response.json()) as { data: Record<string, { media: Media[] }> };

  batch.forEach((name, i) => {
    const media = data[`r${i}`]?.media[0];
    const title = media ? (media.title.english ?? media.title.romaji) : null;
    console.log(`${name}  =>  ${title ?? "NOT FOUND"}`);
    if (media) covers[name] = { id: media.id, title, ...media.coverImage };
  });
}

await writeFile(file("covers.json"), `${JSON.stringify(covers, null, 2)}\n`);
console.log(`\n${Object.keys(covers).length} of ${names.length} found`);
