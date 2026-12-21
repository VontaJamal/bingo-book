import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo";
import "../board/board.css";
import "../show/show.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SHOWS, START } from "../../lib/shows";
import { AnimePage } from "./anime";

export const metadata: Metadata = { title: "Anime" };

/** Any anime in the catalog, at /anime?id=20. The ones on the board have their own page at /show. */
export default function Page() {
  return (
    <Suspense>
      <AnimePage listed={SHOWS} start={START} />
    </Suspense>
  );
}
