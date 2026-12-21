import data from "../data/anime_list.json";
import { buildRankings } from "../lib/rankings";
import { Cliff } from "./cliff";

const BAND: Record<string, string> = {
  S: "bg-roof text-white",
  A: "bg-[#e9792b] text-ink",
  B: "bg-[#f3bd4a] text-ink",
  C: "bg-[#8fc7d3] text-ink",
  D: "bg-[#3d6f8c] text-white",
  F: "bg-ink text-white",
};

export default function Page() {
  const { owner, total, rushmore, tiers } = buildRankings(data);

  return (
    <main>
      <header className="bg-sky">
        <div className="px-4 pt-10 pb-2 text-center sm:pt-14">
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">{owner}&rsquo;s Bingo Book</h1>
          <p className="mt-2 text-lg font-medium">{total} anime watched. Every one graded.</p>
        </div>
        <Cliff shows={rushmore} />
      </header>

      {tiers.map(({ grade, shows }) => (
        <section key={grade} aria-label={`Grade ${grade}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)] border-b-2 border-ink sm:grid-cols-[11rem_minmax(0,1fr)]">
          <div className={`px-3 py-5 text-center ${BAND[grade.charAt(0)]}`}>
            <h2 className="font-display text-4xl leading-none sm:text-6xl">{grade}</h2>
            <p className="mt-2 text-sm font-semibold">{shows.length === 1 ? "1 show" : `${shows.length} shows`}</p>
          </div>
          <ul className="grid content-center gap-x-8 gap-y-2.5 px-4 py-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">
            {shows.map((show) => (
              <li key={show.name} className="min-w-0 text-[1.0625rem] leading-snug font-semibold">
                {show.name}
                {show.note && <span className="block text-sm font-normal text-[#6a5444]">{show.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <footer className="bg-ink px-4 py-8 text-center text-page">
        <p>If you don&rsquo;t know what a Bingo Book is, this ain&rsquo;t for you.</p>
      </footer>
    </main>
  );
}
