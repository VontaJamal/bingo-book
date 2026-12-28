/**
 * Saves which TMDB film or season each AniList anime is to data/tmdb-ids.json: `npm run tmdb-ids`.
 * A film is its id, a season is [series id, season number], and an anime that's a whole series, like One Piece, is [series id].
 */
import { writeFile } from "node:fs/promises";

// Under the Open Database License, and so is what's saved from it. The README says so too.
const LIST = "https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-mini.json";

interface Entry {
  type?: string;
  anilist_id?: number;
  themoviedb_id?: { tv?: number; movie?: number[] };
  season?: { tmdb?: number };
}

const response = await fetch(LIST);
if (!response.ok) throw new Error(`The list answered ${response.status}`);

const ids: Record<string, number | [number, number?]> = {};
for (const { type, anilist_id: id, themoviedb_id: tmdb, season } of (await response.json()) as Entry[]) {
  if (!id || !tmdb) continue;
  // Season 0 is TMDB's pile of extras, and several films can't be told apart, so neither says enough.
  if (tmdb.tv && season?.tmdb) ids[id] = [tmdb.tv, season.tmdb];
  else if (tmdb.tv && !season && type === "TV") ids[id] = [tmdb.tv];
  else if (tmdb.movie?.length === 1) ids[id] = tmdb.movie[0]!;
}

// One line for each, so a change is easy to see.
const lines = Object.entries(ids).map(([id, tmdb]) => `"${id}":${JSON.stringify(tmdb)}`);
await writeFile(new URL("../data/tmdb-ids.json", import.meta.url), `{\n${lines.join(",\n")}\n}\n`);
console.log(`${lines.length} saved`);
