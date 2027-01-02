import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Anime, isHiddenWith, sharesTitle } from "../../lib/catalog";
import type { Status } from "../../lib/status";
import { Blanks } from "../browse/blanks";
import { Sideways } from "../browse/sideways";
import { useTiles } from "../browse/use-tiles";
import type { useCollection } from "../collection";
import { because } from "../discover/because";
import { rowsToCome, useSuggestions } from "../discover/use-suggestions";
import type { Undoable } from "../undo-bar";

const MOST_ROWS = 3;
const ROW = "suggested -mt-2 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto pt-5 pb-3 pl-2 sm:auto-cols-[200px]";

interface Props {
  collection: ReturnType<typeof useCollection>;
  onLast: (last: Undoable | null) => void;
}

/** What goes with the shows they graded, under their rankings. It isn't looked up before someone gets close to it. */
export function NextWatch(props: Props) {
  const ref = useRef<HTMLElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [isEmpty, setIsEmpty] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setIsNear(true), { rootMargin: "600px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className="row next" aria-labelledby="next-watch" hidden={isEmpty}>
      <div className="tag"><h2 id="next-watch">Your next watch</h2></div>
      <div>{isNear ? <Rows {...props} section={ref} onEmpty={setIsEmpty} /> : <BlankRows count={rowsToCome(props.collection.shows, props.collection.board)} />}</div>
    </section>
  );
}

const BlankRow = () => (
  <section className="mt-7" aria-hidden="true">
    <span className="flex min-h-[3.75rem] items-end sm:min-h-12"><span className="blank heading block h-[1lh] w-80 max-w-full" /></span>
    <div className={ROW}><Blanks count={8} /></div>
  </section>
);

/** As many as there will be. With fewer, the page gets longer after someone came back to a spot near its end, and they'd land above it. */
const BlankRows = ({ count }: { count: number }) => Array.from({ length: Math.min(MOST_ROWS, count) }, (_, i) => <BlankRow key={i} />);

function Rows({ collection, onLast, section, onEmpty }: Props & { section: RefObject<HTMLElement | null>; onEmpty: (isEmpty: boolean) => void }) {
  const { find, ranked, hidden } = collection;
  const hold = useHold(section);
  const setStatus = (anime: Anime[], to: Status | null) => {
    hold();
    const putBack = collection.setStatus(anime, to);
    return () => {
      hold();
      putBack();
    };
  };
  const firstGrade: typeof collection.firstGrade = (name, grade) => {
    hold();
    collection.firstGrade(name, grade);
  };
  const undo: typeof collection.undo = (before) => {
    hold();
    collection.undo(before);
  };
  const { tile, changed, dialog, asOf } = useTiles({ ...collection, setStatus, firstGrade, undo }, "rankings", onLast);
  const { shows, board, rankedShows } = asOf;
  const { rows, coming, grow } = useSuggestions(shows, board, (anime) =>
    // One they just said something about stays in its place.
    !changed.has(anime.id) && (
      !!(ranked(anime.id) ?? find(anime.id)) ||
      hidden.some((one) => !changed.has(one.id) && isHiddenWith(anime, one)) ||
      rankedShows.some((show) => sharesTitle(anime, show))
    ));

  const isEmpty = coming === 0 && rows.length === 0;
  useEffect(() => onEmpty(isEmpty), [isEmpty, onEmpty]);

  return (
    <>
      {dialog}
      <BlankRows count={coming} />
      {rows.slice(0, MOST_ROWS).map(({ id, because: show, anime, hasMore }) => (
        <Sideways key={id} title={show ? because(show, board.grades[show.name]) : "Your best matches"} className={ROW} onNearEnd={() => grow(id)}>
          {anime.map((one) => tile(one))}
          {hasMore && <Blanks count={3} />}
        </Sideways>
      ))}
    </>
  );
}

/** A show that's marked as seen goes on top of the page, to be graded. This keeps what's under the pointer from moving down with it. */
function useHold(section: RefObject<HTMLElement | null>) {
  const top = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (top.current === null || !section.current) return;
    const moved = section.current.getBoundingClientRect().top - top.current;
    top.current = null;
    if (moved) scrollBy({ top: moved, behavior: "instant" });
  });
  return () => {
    const now = section.current?.getBoundingClientRect().top ?? innerHeight;
    top.current = now < innerHeight ? now : null;
  };
}
