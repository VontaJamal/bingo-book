import type { Metadata } from "next";
import { MangaRankings } from "./rankings";

export const metadata: Metadata = { title: "Manga rankings" };

export default function Page() {
  return <MangaRankings />;
}
