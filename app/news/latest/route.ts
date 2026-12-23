import { latestNews } from "../../../lib/server/news";

export const dynamic = "force-static";
/** Made ahead of time, like the news page. Once an hour is at most 24 of the day's 1,000 writes to KV, however many people visit. */
export const revalidate = 3600;

/** The stories, for the pages about one anime. Each picks out its own. */
export const GET = async () => Response.json(await latestNews());
