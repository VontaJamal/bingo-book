import "../fonts";
import "../board/board.css";
import "../show/show.css";
import "../watch/watch.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SHOWS, START } from "../../lib/shows";
import { SiteNav } from "../site-nav";
import { AnimePage, Waiting } from "./anime";

export const metadata: Metadata = { title: "Anime" };

/** Any anime in the catalog, at /anime?id=20. The ones on the board have their own page at /show. */
export default function Page() {
  return (
    <Suspense fallback={<><SiteNav /><main className="manga show" data-late><Waiting /></main></>}>
      <AnimePage listed={SHOWS} start={START} />
    </Suspense>
  );
}
