import "../fonts";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SHOWS, START } from "../../lib/shows";
import { BlankPage } from "../browse/blanks";
import { SiteNav } from "../site-nav";
import { Discover } from "./discover";

export const metadata: Metadata = { title: "Discover", description: "Find an anime to watch next, based on what you like." };

export default function Page() {
  return (
    // The studio is in the address, which is only known in the browser.
    <Suspense fallback={<div className="min-h-screen bg-page-dark font-pick text-paper"><SiteNav /><BlankPage title="Discover" /></div>}>
      <Discover listed={SHOWS} start={START} />
    </Suspense>
  );
}
