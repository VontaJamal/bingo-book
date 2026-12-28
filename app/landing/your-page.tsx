import type { CSSProperties } from "react";
import type { Anime } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import type { Picks } from "../../lib/landing";
import { type Grade, GRADES } from "../../lib/rankings";
import { nameOf, standing, toShow } from "../../lib/shows";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";

const EXAMPLE: Grade[] = ["S+", "S+", "S", "S", "S", "A", "A", "A", "A", "A"];
/** More than this doesn't fit on the card. */
const PER_ROW = 5;

interface Props extends Picks {
  popular: Anime[];
}

/**
 * A small copy of someone's own page, filled with what they just did and nothing they haven't.
 * What's there gets bigger the less there is. Before that it's a sample.
 */
export function YourPage({ popular, four, graded, whole }: Props) {
  const isExample = four.length === 0 && graded.length === 0;
  const top = (isExample ? popular.slice(0, 4) : four).map((anime) => standing(toShow(anime), whole[nameOf(anime.id)]));
  const rest = isExample ? EXAMPLE.flatMap((grade, i) => popular[i + 4] ? [{ anime: popular[i + 4]!, grade }] : []) : graded;
  const rows = GRADES.map((grade) => ({ grade, anime: rest.filter((one) => one.grade === grade).map(({ anime }) => anime).slice(0, PER_ROW) }))
    .filter(({ anime }) => anime.length > 0);

  return (
    <figure className="card" data-picks={top.length} data-rows={rows.length} data-long={rows.length > 3 || undefined}>
      <figcaption>{isExample ? "Could be yours" : "On the record"}</figcaption>
      {top.length > 0 && (
        <ol className="top" aria-label="Mt. Rushmore">
          {top.map((show) => <li key={show.name} aria-label={show.label}><span className="art"><Poster show={show} big isLazy /></span></li>)}
        </ol>
      )}
      {rows.length > 0 && (
        <div className="tiers" style={{ "--most": Math.max(...rows.map(({ anime }) => anime.length)) } as CSSProperties}>
          {rows.map(({ grade, anime }) => (
            <div key={grade} className="tier" style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
              <span className="tag"><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>
              <ul>{anime.map((one) => <li key={one.id} aria-label={one.title}><span className="art"><Poster show={toShow(one)} big={top.length < 2} isLazy /></span></li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}
