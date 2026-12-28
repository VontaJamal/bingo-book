import "../fonts";
import "../board/board.css";
import "./credits.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "../site-nav";

export const metadata: Metadata = { title: "Credits", description: "Where the pictures, facts and countries come from." };

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}<span className="sr-only"> (opens in a new tab)</span></a>
);

export default function Page() {
  return (
    <>
      <SiteNav />
      <main className="manga credits">
        <h1>Credits</h1>
        <section>
          <h2>Countries</h2>
          <p>Which countries a show is streaming in comes from <Out href="https://www.justwatch.com">JustWatch</Out>, through TMDB.</p>
          {/* TMDB's terms ask for its logo and this sentence, word for word. */}
          <div>
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer"><img src="/tmdb.svg" alt="TMDB (opens in a new tab)" width="140" height="60" /></a>
            <p>This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
          </div>
          <p>Shows are matched with <Out href="https://github.com/Fribb/anime-lists">anime-lists</Out>, under the <Out href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</Out>.</p>
        </section>
        <section>
          <h2>Anime</h2>
          <p>Covers, facts and streaming links come from <Out href="https://anilist.co">AniList</Out>. Episode names come from <Out href="https://api.tenrai.org/documentation">Tenrai</Out> and AniList.</p>
        </section>
      </main>
    </>
  );
}
