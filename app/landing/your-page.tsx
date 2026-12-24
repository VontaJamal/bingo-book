import type { CSSProperties } from "react";
import type { Anime } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import type { Picks } from "../../lib/landing";
import { type Grade, GRADES } from "../../lib/rankings";
import { toShow } from "../../lib/shows";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";

const SPOTS = [0, 1, 2, 3];
const EXAMPLE: Grade[] = ["S+", "S+", "S", "S", "S", "A", "A", "A", "A", "A"];
/** More than this doesn't fit on the card. */
const ROWS = 3;
const PER_ROW = 5;

interface Props extends Picks {
  popular: Anime[];
}

/** A small copy of someone's own page, filled with what they just did. Before that it’s a made-up one to argue with. */
export function YourPage({ popular, four, graded }: Props) {
  const isExample = four.length === 0 && graded.length === 0;
  const top = isExample ? popular.slice(0, 4) : four;
  const rest = isExample ? EXAMPLE.flatMap((grade, i) => popular[i + 4] ? [{ anime: popular[i + 4]!, grade }] : []) : graded;
  const rows = GRADES.map((grade) => ({ grade, anime: rest.filter((one) => one.grade === grade).map(({ anime }) => anime) }))
    .filter(({ anime }) => anime.length > 0)
    .slice(0, ROWS);

  return (
    <figure className="card">
      <figcaption>{isExample ? "Fight me on this" : "Yours so far"}</figcaption>
      <ol className="top" aria-label="Mt. Rushmore">
        {SPOTS.map((spot) => {
          const anime = top[spot];
          return <li key={spot} aria-label={anime?.title ?? "Empty"}><span className="art">{anime ? <Poster show={toShow(anime)} big isLazy /> : <span className="poster" />}</span></li>;
        })}
      </ol>
      {rows.map(({ grade, anime }) => (
        <div key={grade} className="tier" style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
          <span className="tag"><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>
          <ul>{anime.slice(0, PER_ROW).map((one) => <li key={one.id} aria-label={one.title}><span className="art"><Poster show={toShow(one)} /></span></li>)}</ul>
        </div>
      ))}
    </figure>
  );
}
