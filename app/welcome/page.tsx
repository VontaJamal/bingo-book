import "../board/board.css";
import "../landing/landing.css";
import type { Metadata } from "next";
import catalog from "../../data/catalog.json";
import type { SavedCategory } from "../../lib/catalog";
import { forLanding } from "../../lib/landing";
import { DESCRIPTION } from "../../lib/site";
import { Landing } from "../landing/landing";

export const metadata: Metadata = {
  title: "Pick your four",
  description: DESCRIPTION,
};

/** The landing page at an address of its own, so people with rankings can open it too. */
export default function Page() {
  return <Landing {...forLanding(catalog as unknown as Record<string, SavedCategory>)} />;
}
