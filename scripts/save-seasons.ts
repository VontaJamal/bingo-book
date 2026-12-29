/**
 * Saves which anime are seasons of the same show to data/seasons.json: `npm run seasons`. Run it now and then, after
 * `npm run tmdb-ids`, whose list says what belongs together. A remake with a story of its own is another show there.
 */
import { readFile, writeFile } from "node:fs/promises";
import { type SavedSeason, numberSeasons, shortenCover } from "../lib/seasons.ts";

const PER_PAGE = 50;
const PAUSE_MS = 2500; // AniList allows 30 requests a minute
/** The list has these under a show they don't belong to: Wingman under Adventures of the Monkey King, and Sekiei Ayakashi Mangatan under Persia. */
const NOT_THEIRS = new Set([3021, 12907]);
const SERIES = ["TV", "ONA", "TV_SHORT"];

interface Media {
  id: number;
  format: string | null;
  status: string | null;
  isAdult: boolean;
  episodes: number | null;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string; color: string | null };
  startDate: { year: number | null; month: number | null; day: number | null };
}

const file = (name: string) => new URL(`../data/${name}`, import.meta.url);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(ids: number[]): Promise<Media[]> {
  for (;;) {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query: `query ($ids: [Int]) { Page(perPage: ${PER_PAGE}) { media(id_in: $ids, type: ANIME) { id format status isAdult episodes title { english romaji } coverImage { large color } startDate { year month day } } } }`,
        variables: { ids },
      }),
    });
    if (response.status === 429) {
      await sleep((Number(response.headers.get("Retry-After")) || 60) * 1000);
      continue;
    }
    if (!response.ok) throw new Error(`AniList answered ${response.status}: ${await response.text()}`);
    return ((await response.json()) as { data: { Page: { media: Media[] } } }).data.Page.media;
  }
}

const tmdb: Record<string, number | [number, number?]> = JSON.parse(await readFile(file("tmdb-ids.json"), "utf8"));
const byShow = new Map<number, { id: number; tmdb: number }[]>();
for (const [id, at] of Object.entries(tmdb)) {
  if (Array.isArray(at) && at[1]) byShow.set(at[0], [...(byShow.get(at[0]) ?? []), { id: Number(id), tmdb: at[1] }]);
}
const groups = [...byShow.values()].filter((all) => all.length > 1);
const ids = groups.flat().map(({ id }) => id);
const media = new Map<number, Media>();
for (let at = 0; at < ids.length; at += PER_PAGE) {
  for (const one of await ask(ids.slice(at, at + PER_PAGE))) media.set(one.id, one);
  console.log(`${Math.min(at + PER_PAGE, ids.length)} of ${ids.length}`);
  await sleep(PAUSE_MS);
}

/** Without a day or a month, it's the first one it could be for what's out, and the last one for what isn't. */
function startOf({ status, startDate: { year, month, day } }: Media): number | null {
  if (year === null) return null;
  const isOut = status !== "NOT_YET_RELEASED";
  return year * 10_000 + (month ?? (isOut ? 1 : 12)) * 100 + (day ?? (isOut ? 1 : 31));
}

const shows = groups
  .map((group) => {
    const all = group
      .flatMap(({ id, tmdb: season }) => {
        const one = media.get(id);
        const isSeason = one && !NOT_THEIRS.has(id) && !one.isAdult && one.status !== "CANCELLED" && SERIES.includes(one.format ?? "") && one.episodes !== 1;
        return isSeason ? [{ one, tmdb: season, starts: startOf(one) }] : [];
      })
      .filter(({ one }, _, some) => one.format !== "TV_SHORT" || some.every((other) => other.one.format === "TV_SHORT"))
      .sort((a, b) => (a.starts ?? Number.POSITIVE_INFINITY) - (b.starts ?? Number.POSITIVE_INFINITY));
    const numbers = numberSeasons(all.map(({ one, tmdb: season }) => ({ tmdb: season, titles: [one.title.english ?? "", one.title.romaji ?? ""] })));
    return all.map(({ one, starts }, i): SavedSeason => [
      one.id, one.title.english ?? one.title.romaji ?? "Untitled", shortenCover(one.coverImage.large), one.coverImage.color, one.episodes, starts, numbers[i]!.season, numbers[i]!.part,
    ]);
  })
  .filter((all) => all.length > 1)
  .sort((a, b) => a[0]![0] - b[0]![0]);

// One line for each show, so a change is easy to see.
await writeFile(file("seasons.json"), `[\n${shows.map((all) => JSON.stringify(all)).join(",\n")}\n]\n`);
console.log(`${shows.length} shows with ${shows.flat().length} seasons`);
