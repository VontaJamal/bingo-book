import "../../fonts";
import "../../board/board.css";
import "../../village/village.css";
import "../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import catalog from "../../../data/catalog.json";
import type { SavedCategory } from "../../../lib/catalog";
import { popularOf } from "../../../lib/landing";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { askFirst } from "../ask-first";
import { StartClub } from "./start-club";

export const metadata: Metadata = { title: "Start a club", description: "Watch the same show or read the same manga as your friends or family, then see what everyone thought." };
export const dynamic = "force-dynamic";

const popular = popularOf(catalog as unknown as Record<string, SavedCategory>);

export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { standingOf }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) await askFirst(session.user.id, "/club/new");
  return <StartClub popular={popular} standing={session ? await standingOf(session.user.id) : "out"} />;
}
