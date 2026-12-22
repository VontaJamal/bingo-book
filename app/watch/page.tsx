import "../fonts";
import "./watch.css";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { WatchList } from "./watch-list";

export const metadata: Metadata = { title: "Watch list", description: "The anime you're watching, and what you want to watch next." };

export default function Page() {
  return <WatchList listed={SHOWS} start={START} />;
}
