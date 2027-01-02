import "../../show/show.css";
import "../../watch/watch.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteNav } from "../../site-nav";
import { MangaTitle } from "./title";

export const metadata: Metadata = { title: "Manga" };

/** Any manga in the catalog, at /manga/title?id=30002. */
export default function Page() {
  return <Suspense fallback={<div className="paper"><SiteNav /><main className="manga paper show" data-late /></div>}><MangaTitle /></Suspense>;
}
