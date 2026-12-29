import { unstable_cache } from "next/cache";
import ids from "../../data/tmdb-ids.json";
import { type Offers, type Provider, toCovered, toHomeServices } from "../home-services";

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

/** They hardly change, and only this is kept, because Cloudflare's free plan has a limit on writes. */
const covered = (kind: Kind) =>
  unstable_cache(async () => toCovered(await ask<Provider[]>(`watch/providers/${kind}`)), ["covered", kind], { revalidate: WEEK_SECONDS })();

/** The services that have an anime in a country, by its AniList id. Null without a TMDB token, or when nobody knows. */
export async function homeServicesOf(id: string, country: string): Promise<string[] | null> {
  const found = Object.hasOwn(ids, id) ? (ids as unknown as Record<string, number | [number, number?]>)[id] : undefined;
  if (!process.env.TMDB_TOKEN || !found) return null;
  // Services often have only some seasons, so a season is asked about by itself. One without a number is the whole series.
  const [kind, path] = Array.isArray(found) ? (["tv", `tv/${found[0]}${found[1] ? `/season/${found[1]}` : ""}`] as const) : (["movie", `movie/${found}`] as const);
  const [offers, countries] = await Promise.all([ask<Offers>(`${path}/watch/providers`), covered(kind)]);
  return toHomeServices(offers, countries, country);
}
