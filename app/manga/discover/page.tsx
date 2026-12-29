import type { Metadata } from "next";
import { MangaDiscover } from "./discover";

export const metadata: Metadata = { title: "Discover manga", description: "Find a manga to read next, and mark the ones you’ve read." };

export default function Page() {
  return <MangaDiscover />;
}
