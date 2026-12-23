import "../fonts";
import "../board/board.css";
import "./people.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { toSearch } from "../../lib/people";
import { HAS_ACCOUNTS } from "../../lib/site";
import { People } from "./people";

export const metadata: Metadata = { title: "People", description: "Find people by name and see their anime rankings." };
export const dynamic = "force-dynamic";

const MOST_PAGES = 1000;

/** Everyone who said they can be found, or the ones with a certain name. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { q, page: asked } = await searchParams;
  const search = toSearch(q);
  const page = Math.min(MOST_PAGES, Math.max(1, Math.floor(Number(asked)) || 1));
  const [{ auth }, { findPeople }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/people")]);
  const session = await auth.api.getSession({ headers: await headers() });
  return <People search={search} page={page} {...await findPeople(search, page, session?.user.id)} />;
}
