import "../fonts";
import "../board/board.css";
import "../village/village.css";
import "./club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS } from "../../lib/site";
import { SHORT_SHOWS } from "./one-season";
import { StartClub } from "./start-club";

export const metadata: Metadata = { title: "Start an anime club", description: "Everyone watches the same show, then you get on a video call and talk about it." };
const MOST_OPEN = 24;

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { db }, { openClubs }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/db"), import("../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const [user, open] = await Promise.all([
    session && db.user.findUnique({ where: { id: session.user.id }, select: { handle: true } }),
    openClubs(session?.user.id, MOST_OPEN),
  ]);
  return <StartClub shows={SHORT_SHOWS} open={open} isIn={!!user} hasName={!!user?.handle} />;
}
