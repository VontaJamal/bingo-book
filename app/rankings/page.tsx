import "../board/board.css";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { BoardPage } from "../board/board";

export const metadata: Metadata = { title: "Anime rankings" };

/** The rankings, for anyone. Visitors get the landing page at the main address, so theirs are only here. */
export default function Page() {
  return <BoardPage listed={SHOWS} start={START} />;
}
