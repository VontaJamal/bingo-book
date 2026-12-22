import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import pageCache from "./page-cache";

// Only the news is made again while the site runs, so the smallest free pieces are enough.
export default defineCloudflareConfig({ incrementalCache: pageCache, queue: memoryQueue });
