import "./board/board.css";
import "./landing/landing.css";
import type { Metadata } from "next";
import { Start } from "./home/start";

export const metadata: Metadata = { title: "Anime rankings" };

/** What visitors get. People with an account get app/home/page.tsx here. */
export default function Page() {
  return <Start isVisitor />;
}
