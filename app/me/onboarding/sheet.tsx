import type { Ref } from "react";
import { type Board, SPOTS, toRows } from "../../../lib/board";
import type { Anime } from "../../../lib/catalog";
import { type Show, toShow } from "../../../lib/shows";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { Poster } from "../../board/poster";
import { gradeColor } from "../../landing/grade-pad";

export interface SheetProps {
  ref: Ref<HTMLElement>;
  name: string;
  shows: Show[];
  board: Board;
  /** What stands in the empty places, in red ink, so none of them is blank. */
  popular: Anime[];
  spots?: Ref<HTMLOListElement>;
  /** Lets them take one of the four down. */
  onTakeDown?: (show: Show) => void;
}

/** Someone's page, as far as it's built. */
export function Sheet({ ref, name, shows, board, popular, spots, onTakeDown }: SheetProps) {
  return (
    <section ref={ref} className="so-far" aria-label="Your page so far">
      <p className="who">{name}</p>
      <h2>Mt. Rushmore</h2>
      <Four shows={shows} board={board} popular={popular} {...(spots && { spots })} {...(onTakeDown && { onTakeDown })} />
      <Tiers shows={shows} board={board} />
    </section>
  );
}

export function Four({ shows, board, popular, spots, onTakeDown }: Pick<SheetProps, "shows" | "board" | "popular" | "spots" | "onTakeDown">) {
  const byName = new Map(shows.map((show) => [show.name, show]));
  const four = board.four.flatMap((name) => byName.get(name) ?? []);
  const spare = popular.filter(({ id }) => !four.some((show) => show.id === id));
  return (
    <ol ref={spots} className="top-four" aria-label="Mt. Rushmore">
      {Array.from({ length: SPOTS }, (_, i) => {
        const show = four[i];
        const other = spare[i];
        if (!show) return <li key={i} aria-hidden="true"><span className="art teaser">{other && <Poster show={toShow(other)} />}</span></li>;
        const art = <span className="art"><Poster show={show} big /></span>;
        return <li key={show.name} data-name={show.name} aria-label={show.label}>{onTakeDown ? <button type="button" aria-label={`Take ${show.label} off`} onClick={() => onTakeDown(show)}>{art}</button> : art}</li>;
      })}
    </ol>
  );
}

export function Tiers({ shows, board }: Pick<SheetProps, "shows" | "board">) {
  const byName = new Map(shows.map((show) => [show.name, show]));
  const rows = toRows(board).filter(({ names }) => names.length > 0);
  if (rows.length === 0) return null;
  return (
    <div className="graded-rows">
      {rows.map(({ grade, names }) => (
        <div key={grade} style={gradeColor(grade)}>
          <span className="mark-tag"><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>
          <ul>{names.flatMap((name) => byName.get(name) ?? []).map((show) => <li key={show.name} data-name={show.name} aria-label={show.label}><span className="art"><Poster show={show} /></span></li>)}</ul>
        </div>
      ))}
    </div>
  );
}
