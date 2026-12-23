import type { CacheEntryType, CacheValue, IncrementalCache, WithLastModified } from "@opennextjs/aws/types/overrides.js";
import kv from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import assets from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/** Only the news is made again while the site runs: the page itself, the stories for the anime pages, and what it read from each source. */
const isRemade = (key: string, type?: CacheEntryType) => type === "fetch" || /(^|\/)news(\/latest)?$/.test(key);

/**
 * Pages made during the build go up with the site's files, and only what's made later is written to KV.
 * KV allows 1,000 writes a day for the whole Cloudflare account, and one upload used to take 120 of them.
 */
const pageCache: IncrementalCache = {
  // With this name, OpenNext puts the pages with the files.
  name: assets.name,
  async get<T extends CacheEntryType = "cache">(key: string, type?: T): Promise<WithLastModified<CacheValue<T>> | null> {
    return (isRemade(key, type) && (await kv.get(key, type))) || assets.get(key, type);
  },
  async set(key, value, type) {
    if (isRemade(key, type)) await kv.set(key, value, type);
  },
  async delete(key) {
    if (isRemade(key)) await kv.delete(key);
  },
};

export default pageCache;
