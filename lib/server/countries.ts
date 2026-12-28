import { unstable_cache } from "next/cache";
import ids from "../../data/tmdb-ids.json";
import { type Offers, type Provider, type Reach, toAreas, toReach } from "../countries";

const WAIT_MS = 2_500;
const WEEK_SECONDS = 7 * 24 * 60 * 60;

type Kind = "movie" | "tv";

async function ask<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.themoviedb.org/3/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(WAIT_MS),
    headers: { Accept: "application/json", Authorization: `Bearer ${process.env.TMDB_TOKEN}` },
  });
  if (!response.ok) throw new Error(`TMDB answered ${response.status}`);
  return ((await response.json()) as { results: T }).results;
}

/** The countries each service is in. They hardly change, and only this is kept, because Cloudflare's free plan has a limit on writes. */
const areas = (kind: Kind) =>
  unstable_cache(async () => toAreas(await ask<Provider[]>(`watch/providers/${kind}`)), ["areas", kind], { revalidate: WEEK_SECONDS })();

/** Where each service has an anime, by its AniList id. Null without a TMDB token, or when it isn't known which one it is at TMDB. */
export async function reachOf(id: string): Promise<Record<string, Reach> | null> {
  const found = Object.hasOwn(ids, id) ? (ids as unknown as Record<string, number | [number, number]>)[id] : undefined;
  if (!process.env.TMDB_TOKEN || !found) return null;
  // Services often have only some seasons, so a season is asked about by itself.
  const [kind, path] = Array.isArray(found) ? (["tv", `tv/${found[0]}/season/${found[1]}`] as const) : (["movie", `movie/${found}`] as const);
  const [offers, everywhere] = await Promise.all([ask<Offers>(`${path}/watch/providers`), areas(kind)]);
  return toReach(offers, everywhere);
}
