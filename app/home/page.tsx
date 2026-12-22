import "../board/board.css";
import "../landing/landing.css";
import type { Metadata } from "next";
import { Start } from "./start";

export const metadata: Metadata = { title: "Anime rankings" };

/** The main address for someone with an account, shown at "/" by the rewrite in next.config.ts. */
export default function Page() {
  return <Start isVisitor={false} />;
}
