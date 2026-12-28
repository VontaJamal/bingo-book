import "../../fonts";
import "../../board/board.css";
import "../../village/village.css";
import "../club.css";
import type { Metadata } from "next";
import { Club } from "./club";
import { type ClubProps, findClub } from "./find";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: ClubProps): Promise<Metadata> {
  return { title: (await findClub(props)).name, robots: { index: false } };
}

/** A club, for the people in it. */
export default async function Page(props: ClubProps) {
  const [club, { SHORT_SHOWS }] = await Promise.all([findClub(props), import("../../../lib/server/club-shows")]);
  return <Club key={club.round.id} club={club} shows={SHORT_SHOWS} />;
}
