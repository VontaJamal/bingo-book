import "../fonts";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { Discover } from "./discover";

export const metadata: Metadata = { title: "Discover", description: "Find an anime to watch next, based on what you like." };

export default function Page() {
  return <Discover listed={SHOWS} start={START} />;
}
