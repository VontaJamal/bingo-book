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

/** A small copy of someone's own page, with what they just did. Until they've picked and graded, popular shows fill the rest, so nothing on it is ever empty. */
export function YourPage({ popular, four, graded, whole }: Props) {
  const taken = new Set([...four, ...graded.map(({ anime }) => anime)].map(({ id }) => id));
  const spare = popular.filter(({ id }) => !taken.has(id));
  const top = [...four, ...spare.splice(0, 4 - four.length)].map((anime) => standing(toShow(anime), whole[nameOf(anime.id)]));
  const rest = graded.length > 0 ? graded : EXAMPLE.flatMap((grade, i) => spare[i] ? [{ anime: spare[i], grade }] : []);
  const rows = GRADES.map((grade) => ({ grade, anime: rest.filter((one) => one.grade === grade).map(({ anime }) => anime).slice(0, PER_ROW) }))
    .filter(({ anime }) => anime.length > 0);

  return (
    <figure className="card" aria-label="What your page looks like">
      <ol className="top" aria-label="Mt. Rushmore">
        {top.map((show) => <li key={show.name} aria-label={show.label}><span className="art"><Poster show={show} big isLazy /></span></li>)}
      </ol>
      <div className="tiers">
        {rows.map(({ grade, anime }) => (
          <div key={grade} className="tier" style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
            <span className="tag"><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>
            <ul>{anime.map((one) => <li key={one.id} aria-label={one.title}><span className="art"><Poster show={toShow(one)} isLazy /></span></li>)}</ul>
          </div>
        ))}
      </div>
    </figure>
  );
}
