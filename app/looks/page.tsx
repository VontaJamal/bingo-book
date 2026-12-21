import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo/wdth.css";
import "./looks.css";
import type { Metadata } from "next";
import list from "../../data/anime_list.json";
import covers from "../../data/covers.json";
import { type BoardShow, type Cover, toBoard } from "../../lib/board";
import { Looks } from "./looks";

export const metadata: Metadata = { title: "Three looks for the board" };

export default function Page() {
  const found: Record<string, Cover | undefined> = covers;
  const shows: BoardShow[] = list.anime.map(({ name }) => ({
    name,
    label: name.replace(" (franchise)", ""),
    cover: found[name] ?? null,
  }));
  return <Looks shows={shows} start={toBoard(list)} />;
}
