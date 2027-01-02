import "../../fonts";
import "../../board/board.css";
import "../../village/village.css";
import "../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { findHref } from "../../../lib/club";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { askFirst } from "../ask-first";
import { FindClub } from "./find-club";

export const metadata: Metadata = { title: "Find a club", description: "Find people watching the show or reading the manga you want.", robots: { index: false } };
export const dynamic = "force-dynamic";

const MOST_TYPED = 80;
const MOST_PAGES = 1000;

/** Public clubs, for someone who's old enough. Nobody else gets to see even one. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { q, page: asked } = await searchParams;
  const typed = typeof q === "string" ? q.trim().slice(0, MOST_TYPED) : "";
  const page = Math.min(Math.max(Math.trunc(Number(asked)) || 1, 1), MOST_PAGES);
  const [{ auth }, { findPublicClubs, grownOf }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return <FindClub who="out" />;
  await askFirst(session.user.id, findHref());
  const who = await grownOf(session.user.id);
  return who === "ok" ? <FindClub who="ok" typed={typed} page={page} {...await findPublicClubs(session.user.id, typed, page)} /> : <FindClub who={who} />;
}
