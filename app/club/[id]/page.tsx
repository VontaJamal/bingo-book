import "../../fonts";
import "../../board/board.css";
import "../../village/village.css";
import "../club.css";
import type { Metadata } from "next";
import { Join } from "../join";
import { SHORT_SHOWS } from "../one-season";
import { Club } from "./club";
import { type ClubProps, findClub } from "./find";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: ClubProps): Promise<Metadata> {
  const { club, open } = await findClub(props);
  return { title: (club ?? open).name, robots: { index: false } };
}

/** A club, for the people in it. An open one can be joined here by anyone else. */
export default async function Page(props: ClubProps) {
  const { club, open, viewerId } = await findClub(props);
  if (club) return <Club key={club.round.id} club={club} shows={SHORT_SHOWS} />;
  const { db } = await import("../../../lib/server/db");
  const user = viewerId ? await db.user.findUnique({ where: { id: viewerId }, select: { handle: true } }) : null;
  return <Join invite={null} club={open} isIn={!!user} hasName={!!user?.handle} />;
}
