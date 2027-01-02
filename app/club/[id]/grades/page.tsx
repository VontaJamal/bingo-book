import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { type ClubProps, findClub } from "../find";
import { Grades } from "./grades";

export const metadata: Metadata = { title: "The club’s grades", robots: { index: false } };
export const dynamic = "force-dynamic";

/** What everyone in the club graded a show. */
export default async function Page(props: ClubProps) {
  const club = await findClub(props);
  return <Grades key={club.round.id} club={club} />;
}
