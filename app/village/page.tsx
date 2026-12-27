import "../fonts";
import "../board/board.css";
import "./village.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { popular } from "../../data/catalog.json";
import { toCode, toIds } from "../../lib/village";
import type { ClubCard } from "../../lib/club";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { Village, WhoLikesShow } from "./village";

export const metadata: Metadata = { title: "Village", description: "Find people who like the same anime, and see their rankings." };
export const dynamic = "force-dynamic";

const MOST_PAGES = 1000;
const LOOKUPS_PER_MINUTE = 20;
/** Enough to fill a wide screen. */
const MOST_COVERS = 36;
const MOST_OPEN = 6;

/** People who said they can be found: by taste, by a show they like, or by the ID they gave out. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<"id" | "page" | "anime", string | string[] | undefined>> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { id, page: asked, anime } = await searchParams;
  const typed = typeof id === "string" ? id.trim().slice(0, 40) : "";
  const ids = toIds(anime);
  const page = Math.min(MOST_PAGES, Math.max(1, Math.floor(Number(asked)) || 1));
  const [{ auth }, { findPeople, findPeopleWhoLike, findTopShows, handleFor }, { askerOf, isWithin }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/village"), import("../../lib/server/guard")]);
  const from = await headers();
  const session = await auth.api.getSession({ headers: from });
  const viewerId = session?.user.id;

  if (ids.length > 0) return <WhoLikesShow ids={ids} page={page} {...await findPeopleWhoLike(ids, page, viewerId)} />;

  let problem: string | null = null;
  if (typed) {
    const code = toCode(typed);
    if (!code) problem = "An ID is 5 letters and numbers, like K7M2Q.";
    // So nobody can go through all of them.
    else if (!(await isWithin(`id:${askerOf(from, viewerId)}`, LOOKUPS_PER_MINUTE, 60))) problem = "That’s a lot of IDs. Try again in a minute.";
    else {
      const handle = await handleFor(code, viewerId);
      if (handle) redirect(profileHref(handle));
      problem = "That ID didn’t open a profile. Check it again, or it may be private.";
    }
  }
  const [found, top, clubs, open] = await Promise.all([
    findPeople(page, viewerId),
    page === 1 ? findTopShows() : [],
    viewerId && page === 1 ? import("../../lib/server/club").then(({ clubsOf }) => clubsOf(viewerId)) : ([] as ClubCard[]),
    page === 1 ? import("../../lib/server/club").then(({ openClubs }) => openClubs(viewerId, MOST_OPEN)) : [],
  ]);
  const isAlone = page === 1 && !found.hasMore && found.people.every(({ isMe }) => isMe);
  return <Village typed={typed} problem={problem} page={page} clubs={clubs} open={open} top={top} popular={isAlone ? popular.anime.slice(0, MOST_COVERS) : null} listed={SHOWS} start={START} {...found} />;
}
