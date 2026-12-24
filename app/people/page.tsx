import "../fonts";
import "../board/board.css";
import "./people.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { toIds, toSearch } from "../../lib/people";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { People, WhoLikesShow } from "./people";

export const metadata: Metadata = { title: "People", description: "Find people who like the same anime, and see their rankings." };
export const dynamic = "force-dynamic";

const MOST_PAGES = 1000;

/** People who said they can be found: by taste, by a show they like, or by name. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<"q" | "page" | "anime", string | string[] | undefined>> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { q, page: asked, anime } = await searchParams;
  const search = toSearch(q);
  const ids = toIds(anime);
  const page = Math.min(MOST_PAGES, Math.max(1, Math.floor(Number(asked)) || 1));
  const [{ auth }, { findPeople, findPeopleWhoLike, findTopShows }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/people")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const viewerId = session?.user.id;

  if (ids.length > 0) return <WhoLikesShow ids={ids} page={page} {...await findPeopleWhoLike(ids, page, viewerId)} />;
  const isStart = !search && page === 1;
  const [found, top] = await Promise.all([findPeople(search, page, viewerId), isStart ? findTopShows() : []]);
  return <People search={search} page={page} top={top} listed={SHOWS} start={START} {...found} />;
}
