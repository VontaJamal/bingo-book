import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo";
import "./board.css";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { BoardPage } from "./board";

export const metadata: Metadata = { title: "My board" };

export default function Page() {
  return <BoardPage listed={SHOWS} start={START} />;
}
