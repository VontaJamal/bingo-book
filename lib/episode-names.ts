/** What episodes are called. Everything that knows about Tenrai, which has MyAnimeList's episodes, lives in this file. */
const ENDPOINT = "https://api.tenrai.org/v1";
const PER_PAGE = 100;
/** Tenrai takes 120 requests a minute. */
const APART_MS = 500;
/** One that doesn't answer would hold up the ones after it. */
const GIVE_UP_MS = 8000;

export type EpisodeNames = ReadonlyMap<number, string>;

/** A name that only says which episode it is isn't one. */
const isName = (name: string): boolean => name !== "" && !/^(episode|ep\.?)?\s*#?\d+$|^tb[ad]$/i.test(name);

/**
 * AniList's names look like "Episode 3 - Killing Magic". They're from streaming sites, where a second season can carry
 * on counting from the first, so they only count when they start at 1 and fit.
 */
export function readNames(titles: string[], total: number | null): EpisodeNames {
  const names = new Map<number, string>();
  for (const title of titles) {
    const [, number, name = ""] = title.match(/^Episode (\d+)\s*[-–:]\s*(.+)$/i) ?? [];
    if (number && isName(name.trim())) names.set(Number(number), name.trim());
  }
  return names.has(1) && Math.max(...names.keys()) <= (total ?? Number.POSITIVE_INFINITY) ? names : new Map();
}

export const pageOf = (episode: number): number => Math.max(1, Math.ceil(episode / PER_PAGE));

let last: Promise<unknown> = Promise.resolve();

/** One page of names by the anime's MyAnimeList id, after the requests before it. */
export function fetchNames(malId: number, page: number): Promise<EpisodeNames> {
  const answer = last.then(async () => {
    const response = await fetch(`${ENDPOINT}/anime/${malId}/episodes?page=${page}`, { signal: AbortSignal.timeout(GIVE_UP_MS) });
    if (response.status === 404) return new Map<number, string>();
    if (!response.ok) throw new Error(`The episodes answered ${response.status}`);
    const { data } = (await response.json()) as { data: { mal_id: number; title: string | null }[] };
    return new Map(data.map(({ mal_id, title }) => [mal_id, title?.trim() ?? ""] as const).filter(([, name]) => isName(name)));
  });
  last = answer.catch(() => {}).then(() => new Promise((resolve) => setTimeout(resolve, APART_MS)));
  return answer;
}
