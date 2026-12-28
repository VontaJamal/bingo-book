import "./board/board.css";
import "./landing/landing.css";
import type { Metadata } from "next";
import { tabTitle } from "../lib/site";
import { Start } from "./home/start";

// The layout adds the site's name to every page but this one, which is in the same folder.
export const metadata: Metadata = { title: tabTitle("Anime rankings") };

/** What visitors get. People with an account get app/home/page.tsx here. */
export default function Page() {
  return <Start isVisitor />;
}
