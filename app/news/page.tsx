import "../fonts";
import "./news.css";
import type { Metadata } from "next";
import { latestNews } from "../../lib/server/news";
import { SHOWS, START } from "../../lib/shows";
import { News } from "./news";

export const metadata: Metadata = { title: "News", description: "The latest anime news, with the shows on your lists picked out." };

/** The page is made ahead of time and refreshed in the background, so nobody waits for the news sites. Each time takes one of the day's 1,000 writes to KV. */
export const revalidate = 1800;

export default async function Page() {
  return <News stories={await latestNews()} listed={SHOWS} start={START} />;
}
