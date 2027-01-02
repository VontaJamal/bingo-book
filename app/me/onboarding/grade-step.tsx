import { animate, spring } from "animejs";
import { useLayoutEffect, useRef, useState } from "react";
import type { Anime } from "../../../lib/catalog";
import { type Kinds, toGrade } from "../../../lib/landing";
import type { Grade } from "../../../lib/rankings";
import { mangaName } from "../../../lib/shelf";
import { nameOf, toShow } from "../../../lib/shows";
import { calm } from "../../board/calm";
import { print } from "../../board/grade-mark";
import { Poster } from "../../board/poster";
import { useCatalog } from "../../browse/use-catalog";
import { flyFrom } from "../../landing/fly";
import { GradePad, reactionTo } from "../../landing/grade-pad";
import { SIDES } from "../../side";
import type { StepProps } from "./shared";

const MOST = 24;
/** A double tap can't grade the next one too. */
const BETWEEN_MS = 250;
/** After this many, moving on is the main thing to do. */
const ENOUGH = 3;

/** A few to grade, closest to their four first. Each one flies to its row on their page. */
export function GradeStep({ isManga, anime, manga, popular, kinds, sheetOf, thump, onNext }: StepProps & { kinds: Kinds }) {
  const words = SIDES[isManga ? "manga" : "anime"];
  const { anime: mangas, status } = useCatalog(isManga ? { manga: "popular" } : { category: "popular" });
  const [skipped, setSkipped] = useState<number[]>([]);
  const [last, setLast] = useState<{ one: Anime; name: string; grade: Grade } | null>(null);
  const root = useRef<HTMLElement>(null);
  const from = useRef<{ name: string; box: DOMRect } | null>(null);
  const gradedAt = useRef(0);

  const { board } = isManga ? manga : anime;
  const four = anime.shows.flatMap(({ name, id, cover }) => (board.four.includes(name) ? [{ id: id ?? cover?.id ?? 0 }] : []));
  const queue = (isManga ? mangas.filter(({ id }) => !manga.find(id)).slice(0, MOST) : toGrade(popular, four, kinds, MOST).filter(({ id }) => !anime.find(id) && !anime.ranked(id)))
    .filter(({ id }) => !skipped.includes(id));
  const [now, ...next] = queue;
  const count = Object.keys(board.grades).length;

  const give = (grade: Grade) => {
    const cover = root.current?.querySelector(".current");
    if (!now || !cover || performance.now() - gradedAt.current < BETWEEN_MS) return;
    gradedAt.current = performance.now();
    const name = isManga ? mangaName(now.id) : nameOf(now.id);
    from.current = { name, box: cover.getBoundingClientRect() };
    setLast({ one: now, name, grade });
    if (isManga) manga.gradeRead(now, grade, true);
    else anime.gradeSeen(now, grade);
  };
  const undo = () => {
    if (!last) return;
    (isManga ? manga : anime).takeOut(last.name);
    setLast(null);
    // The button they pressed is gone.
    root.current?.querySelector("h1")?.focus({ preventScroll: true });
  };

  useLayoutEffect(() => {
    const flight = from.current;
    from.current = null;
    if (!flight || calm()) return;
    const landed = root.current?.querySelector<HTMLElement>(`.graded-rows [data-name="${CSS.escape(flight.name)}"]`);
    if (landed) flyFrom(landed, flight.box);
    thump();
  }, [board.grades]);
  useLayoutEffect(() => {
    const coming = root.current?.querySelector(".current");
    if (coming && !calm()) animate(coming, { x: [70, 0], opacity: [0, 1], ease: spring({ stiffness: 300, damping: 24 }) });
  }, [now?.id]);

  return (
    <main ref={root} className="split grading">
      <div className="asking">
        <h1 tabIndex={-1}>Grade what you’ve {isManga ? "read" : "seen"}</h1>
        {now ? (
          <div className="one-by-one">
            <div className="stack">
              {next.slice(0, 2).map((one) => <span key={one.id} className="behind" aria-hidden="true"><span className="art"><Poster show={toShow(one)} /></span></span>)}
              <span key={now.id} className="current"><span className="art"><Poster show={toShow(now)} big /></span></span>
            </div>
            <div>
              <h2 aria-live="polite" data-long={now.title.length > 26 || undefined}>{now.title}</h2>
              <GradePad title={now.title} onGrade={give} />
              <p className="acts"><button type="button" className="quiet" onClick={() => { setLast(null); setSkipped([...skipped, now.id]); }}>{words.notDone}</button></p>
            </div>
          </div>
        ) : <p className="line" role="status">{isManga && status === "loading" ? "Looking…" : isManga && status === "error" ? "The manga didn’t load. You can grade some later." : "That’s all of these. You can grade anything else any time."}</p>}
        <div className="acts">
          <button type="button" className={count >= ENOUGH || !now ? "go big" : "go dark"} onClick={onNext}>{!now ? "Keep going" : count > 0 ? "That’s enough for now" : "Skip"}</button>
          <span className="after-grade"><span role="status">{last && <><strong>{last.one.title}, {print(last.grade)}.</strong> {reactionTo(last.grade)}</>}</span>{last && <button type="button" className="quiet" onClick={undo}>Undo</button>}</span>
        </div>
      </div>
      {sheetOf({ popular: isManga && mangas.length > 0 ? mangas : popular })}
    </main>
  );
}
