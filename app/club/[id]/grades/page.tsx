import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clubHref } from "../../../../lib/club";
import { type ClubProps, findClub } from "../find";
import { Grades } from "./grades";

export const metadata: Metadata = { title: "The club’s grades", robots: { index: false } };
export const dynamic = "force-dynamic";

/** What everyone in the club graded a show. */
export default async function Page(props: ClubProps) {
  const { club } = await findClub(props);
  if (!club) redirect(clubHref((await props.params).id));
  return <Grades key={club.round.id} club={club} />;
}
