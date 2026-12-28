import { useLayoutEffect, useRef, useState } from "react";
import type { Whole } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { nameOf, standing, toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { RushmoreDialog } from "../board/rushmore-dialog";
import { Cross } from "./cross";
import { flyFrom } from "./fly";
import { Tray } from "./tray";

const SPOTS = [0, 1, 2, 3];
/** How many covers roll by in each frame before it stops, when the page opens. The motion is in landing.css. */
const ROLL = 4;

interface Props {
  popular: Anime[];
  /** What they may want to pick, before the popular ones. */
  first: Anime[];
  four: (Anime | null)[];
  whole: Record<string, Whole>;
  /** `as` is null when it's just this anime. */
  onPick: (anime: Anime, as: Whole | null) => void;
  onDrop: (spot: number) => void;
}

/** A row of covers, and four spots under it. Tapping a cover asks if they mean its franchise, when it has one, and drops it into the next spot. */
export function PickFour({ popular, first, four, whole, onPick, onDrop }: Props) {
  const frames = useRef<HTMLOListElement>(null);
  /** Where the last cover was tapped, so that it can fly from there. */
  const from = useRef<{ id: number; box: DOMRect } | null>(null);
  const [asking, setAsking] = useState<{ anime: Anime; tile: Element } | null>(null);
  const picked = four.flatMap((anime) => anime ?? []);
  const isFull = picked.length === 4;
  const next = four.indexOf(null);
  const hasStarted = picked.length > 0;

  useLayoutEffect(() => {
    const flight = from.current;
    from.current = null;
    const spot = flight && frames.current?.querySelector<HTMLElement>(`[data-id="${flight.id}"]`);
    if (spot && !calm()) flyFrom(spot, flight.box);
  }, [four]);

  const showOf = (anime: Anime) => standing(toShow(anime), whole[nameOf(anime.id)]);
  const pick = ({ anime, tile }: { anime: Anime; tile: Element }, as: Whole | null) => {
    from.current = { id: anime.id, box: tile.getBoundingClientRect() };
    onPick(anime, as);
  };

  return (
    <>
      <Tray popular={popular} first={first} picked={picked} isFull={isFull} asking={asking?.anime.id} onPick={(anime, tile) => { if (!asking) setAsking({ anime, tile }); }} />
      <div className="spots">
        <ol ref={frames}>
          {SPOTS.map((spot) => {
            const anime = four[spot];
            const show = anime && showOf(anime);
            return (
              <li key={spot} data-id={anime?.id} data-cover={(anime ?? popular[spot])?.id}>
                {show ? (
                  <button type="button" onClick={() => onDrop(spot)} aria-label={`Take ${show.label} off`}>
                    <span className="art"><Poster show={show} big /></span>
                    <span className="plate">{show.label}</span>
                    {show.isFranchise && <span className="franchise">Franchise</span>}
                    <span className="off" aria-hidden="true"><Cross /><span>Take it off</span></span>
                  </button>
                ) : (
                  <span className="tease" data-next={spot === next || undefined} aria-hidden="true">
                    <span className="art"><span className="window">
                      <span className="roll">
                        {Array.from({ length: ROLL }, (_, i) => popular[spot + i * 4]).map((one, i) => one && <Poster key={one.id} show={toShow(one)} big={i === 0} isLazy />)}
                      </span>
                    </span></span>
                    <span className="plate">{spot === next ? `Pick ${spot + 1} goes here` : `Pick ${spot + 1}`}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {asking && <RushmoreDialog show={toShow(asking.anime)} four={picked.map(showOf)} onSwap={(_, as) => pick(asking, as)} onClose={() => setAsking(null)} />}
      <p className="sr-only" role="status">{hasStarted && `${picked.length} of 4 picked`}</p>
    </>
  );
}
