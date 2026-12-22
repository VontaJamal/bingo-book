import { unstable_cache } from "next/cache";
import catalog from "../../data/catalog.json";
import { kindOf } from "../news/kind";
import { nameAll, showsIn } from "../news/match";
import { readRss } from "../news/rss";
import { type Source, SOURCES } from "../news/sources";
import type { News, Story } from "../news/story";
import { fetchUpcoming, upcomingIn } from "../news/upcoming";

const FRESH_SECONDS = 15 * 60;
const WAIT_MS = 8_000;
const MOST_BYTES = 3_000_000;
const MOST_PER_SOURCE = 60;
const OLDEST_MS = 14 * 24 * 60 * 60 * 1000;

/** A feed's text. Throws when it's over the limit, so no site can fill up the memory. */
async function download({ name, feed }: Source): Promise<string> {
  const response = await fetch(feed, {
    cache: "no-store", // what's read from it is kept instead, below
    redirect: "manual", // so it counts as a failure, or a feed could send the server anywhere, like to its own network
    signal: AbortSignal.timeout(WAIT_MS),
    headers: { Accept: "application/rss+xml, application/xml;q=0.9", "User-Agent": "Mozilla/5.0 (compatible; NewsReader/1.0)" },
  });
  if (!response.ok || !response.body) throw new Error(`${name} answered ${response.status}`);
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    bytes += chunk.byteLength;
    if (bytes > MOST_BYTES) throw new Error(`${name} sent more than ${MOST_BYTES} bytes`);
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/**
 * One source's stories. Each source is asked at most once every 15 minutes, however many people
 * visit. When one is down, Next.js keeps what it had, until it answers again.
 */
const storiesFrom = (source: Source) =>
  unstable_cache(
    async () => readRss(await download(source), source, Date.now()).sort((a, b) => b.at - a.at).slice(0, MOST_PER_SOURCE),
    ["news", source.name, source.feed],
    { revalidate: FRESH_SECONDS },
  )();

/** Announced anime, asked for a few times a day. */
const upcoming = unstable_cache(() => fetchUpcoming(AbortSignal.timeout(WAIT_MS * 2)), ["upcoming"], { revalidate: 6 * 60 * 60 });

const WELL_KNOWN = nameAll([...new Set(Object.values(catalog).flatMap(({ anime }) => anime.map(({ title }) => title)))].map((label) => ({ label })));

/** The latest from every source, newest first, of the kinds people come for. A source that never answered is left out. */
export async function latestNews(): Promise<News[]> {
  const [announced, ...answers] = await Promise.allSettled([upcoming(), ...SOURCES.map(storiesFrom)]);
  for (const answer of [announced, ...answers]) if (answer.status === "rejected") console.error("News:", answer.reason);
  const coming = announced.status === "fulfilled" ? announced.value : [];
  const stories = answers.flatMap((answer) => (answer.status === "fulfilled" ? answer.value : []));
  const byHref = new Map(stories.map((story: Story) => [story.href, story]));
  return [...byHref.values()]
    .filter(({ at }) => at > Date.now() - OLDEST_MS)
    .sort((a, b) => b.at - a.at)
    .flatMap((story) => {
      const kind = kindOf(story.title);
      return kind ? { ...story, kind, names: showsIn(story, WELL_KNOWN).map(({ label }) => label), coming: upcomingIn(story, coming) } : [];
    });
}
