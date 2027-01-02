import "../fonts";
import "../board/board.css";
import "./village.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { popular } from "../../data/catalog.json";
import { toIds } from "../../lib/village";
import type { ClubCard } from "../../lib/club";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { Village, WhoLikesShow } from "./village";

export const metadata: Metadata = { title: "Village", description: "Find people who like the same anime, and see their rankings." };
export const dynamic = "force-dynamic";

const MOST_PAGES = 1000;
/** Enough to fill a wide screen. */
const MOST_COVERS = 36;

/** People who said they can be found: by taste, by a show they like, or by the ID they gave out. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<"id" | "page" | "anime", string | string[] | undefined>> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { id, page: asked, anime } = await searchParams;
  const typed = typeof id === "string" ? id.trim().slice(0, 40) : "";
  const ids = toIds(anime);
  const page = Math.min(MOST_PAGES, Math.max(1, Math.floor(Number(asked)) || 1));
  const [{ auth }, { findPeople, findPeopleWhoLike, findTopShows }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/village")]);
  const from = await headers();
  const session = await auth.api.getSession({ headers: from });
  const viewerId = session?.user.id;

  if (ids.length > 0) return <WhoLikesShow ids={ids} page={page} {...await findPeopleWhoLike(ids, page, viewerId)} />;

  let problem: string | null = null;
  if (typed) {
    const { lookUp } = await import("../../lib/server/look-up");
    const answer = await lookUp(typed, from, viewerId);
    if ("handle" in answer) redirect(profileHref(answer.handle));
    problem = answer.problem;
  }
  const [found, top, clubs] = await Promise.all([
    findPeople(page, viewerId),
    page === 1 ? findTopShows() : [],
    viewerId && page === 1 ? import("../../lib/server/club").then(({ clubsOf }) => clubsOf(viewerId)) : ([] as ClubCard[]),
  ]);
  const isAlone = page === 1 && !found.hasMore && found.people.every(({ isMe }) => isMe);
  return <Village typed={typed} problem={problem} page={page} clubs={clubs} top={top} popular={isAlone ? popular.anime.slice(0, MOST_COVERS) : null} listed={SHOWS} start={START} {...found} />;
}
