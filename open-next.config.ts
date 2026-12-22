import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

// Only the news is made again while the site runs, so the smallest free pieces are enough.
export default defineCloudflareConfig({ incrementalCache: kvIncrementalCache, queue: memoryQueue });
