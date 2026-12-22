/** A site the news comes from. */
export interface Source {
  /** Shown on every story. */
  name: string;
  /** Its RSS feed. This has to be the final address, because redirects aren't followed. */
  feed: string;
  /** Its stories have to be on this site or below it, or they're left out. */
  site: string;
  /** Where its pictures may come from: a host, and a folder when others use that host too. */
  pictures: { host: string; folder?: string }[];
}

/**
 * Where the news comes from. To add or drop a site, change this list, and restart the site
 * so that next.config.ts lets its pictures in.
 *
 * Something that isn't RSS needs its own reader next to rss.ts that makes the same `Story`,
 * and a line in lib/server/news.ts. The page stays as it is.
 */
export const SOURCES: Source[] = [
  { name: "Crunchyroll", feed: "https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss", site: "crunchyroll.com", pictures: [{ host: "a.storyblok.com", folder: "/f/178900/" }] },
  { name: "Anime News Network", feed: "https://www.animenewsnetwork.com/news/rss.xml?ann-edition=us", site: "animenewsnetwork.com", pictures: [] },
  { name: "MyAnimeList", feed: "https://myanimelist.net/rss/news.xml", site: "myanimelist.net", pictures: [{ host: "cdn.myanimelist.net", folder: "/s/common/uploaded_files/" }] },
  { name: "Anime Corner", feed: "https://animecorner.me/feed/", site: "animecorner.me", pictures: [] },
  { name: "Anime Hunch", feed: "https://animehunch.com/feed/", site: "animehunch.com", pictures: [{ host: "animehunch.com", folder: "/wp-content/" }] },
  { name: "ComicBook", feed: "https://comicbook.com/category/anime/feed/", site: "comicbook.com", pictures: [{ host: "comicbook.com", folder: "/wp-content/" }] },
];
