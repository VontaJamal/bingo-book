import { useEffect, useRef, useState } from "react";
import { calm } from "../../board/calm";
import { MangaRack, Rack, tilesOf, TO_GO, useWall } from "../../profile/wall";
import { useCatalog } from "../../browse/use-catalog";
import type { StepProps } from "./shared";

/** How long a cover flies, and how far apart the four go off. */
const LANDED_MS = 380;
const APART_MS = 110;

/** A wall of covers, and the four places on their page. */
export function PickStep({ isManga, anime, manga, popular, sheetOf, thump, party, onNext }: StepProps) {
  const many = isManga ? "manga" : "anime";
  const [theirs] = useState(() => tilesOf(anime));
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const later = (job: () => void, ms: number) => timers.current.add(setTimeout(job, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const { anime: mangas } = useCatalog(isManga ? { manga: "popular" } : { category: "popular" });

  const land = (count: number) => {
    later(thump, LANDED_MS);
    if (count !== 4 || calm()) return;
    later(() => spots.current?.querySelectorAll("li").forEach((spot, i) => later(() => party(spot), i * APART_MS)), LANDED_MS);
  };
  const { shows, board, place } = isManga ? manga : anime;
  const { spots, typed, setTyped, said, isFull, takeDown, wall } = useWall({
    shows, board, place, isManga,
    putUp: ({ show, anime: one }) => (isManga ? manga.putUp(one!) : anime.putUp(show.name, one)),
    drop: (name) => void (isManga ? manga : anime).takeOut(name),
    onUp: () => land(board.four.length + 1),
  });
  const count = board.four.length;

  return (
    <main className="split picking">
      <div className="asking">
        <h1 tabIndex={-1}>Pick your <em>four</em></h1>
        <p className="line">{count === 0 ? `Your four favorite ${many} of all time. Tap a cover and it goes up on your Mt. Rushmore.` : isFull ? "That’s your Mt. Rushmore." : TO_GO[count]}</p>
        <div className="tools">
          <label>
            <span className="sr-only">Search any {many}</span>
            <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={`Search any ${many}`} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
          </label>
          {isFull ? <button type="button" className="go big" onClick={onNext}>Keep going</button> : <button type="button" className="quiet" onClick={onNext}>{count > 0 ? "Finish later" : "Skip"}</button>}
        </div>
        <p className="sr-only" role="status">{said}</p>
        {isManga ? <MangaRack typed={typed} {...wall} /> : <Rack typed={typed} theirs={theirs} find={anime.find} isHidden={anime.isHidden} {...wall} />}
      </div>
      {sheetOf({ spots, onTakeDown: takeDown, popular: isManga && mangas.length > 0 ? mangas : popular })}
    </main>
  );
}
