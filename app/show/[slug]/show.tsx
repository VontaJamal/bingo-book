"use client";

import { animate } from "animejs";
import { useEffect, useRef, useState } from "react";
import type { Board, ShowFacts } from "../../../lib/board";
import { fetchSynopsis } from "../../../lib/catalog";
import { COLORS } from "../../../lib/colors";
import type { Grade } from "../../../lib/rankings";
import type { Show } from "../../../lib/shows";
import { calm } from "../../board/calm";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { SwapDialog } from "../../board/swap-dialog";
import { useBoard } from "../../board/use-board";
import { Details } from "../details";
import { GradeSlider } from "../grade-slider";

function useSynopsis(id: number | undefined) {
  const [synopsis, setSynopsis] = useState<string | null>(null);
  useEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    // The page is complete without it, so a busy catalog just means no synopsis.
    fetchSynopsis(id, controller.signal).then(setSynopsis, () => {});
    return () => controller.abort();
  }, [id]);
  return synopsis;
}

export function ShowPage({ show, facts, shows, start }: { show: Show; facts: ShowFacts | null; shows: Show[]; start: Board }) {
  const { board, place } = useBoard(start);
  const synopsis = useSynopsis(show.isFranchise ? undefined : show.cover?.id);
  const [sliding, setSliding] = useState<Grade | null>(null);
  const [swapping, setSwapping] = useState(false);
  const stamp = useRef<HTMLParagraphElement>(null);

  const saved = board.grades[show.name];
  const grade = saved && (sliding ?? saved);

  // The stamp lands on arrival, and again each time a new grade is saved.
  useEffect(() => {
    if (stamp.current && !calm()) animate(stamp.current, { scale: [1.6, 1], opacity: [0, 1], duration: 380, ease: "outExpo" });
  }, [saved]);

  return (
    <Details
      {...show}
      facts={facts}
      synopsis={synopsis}
      shows={shows}
      board={board}
      from={show.slug}
      {...(grade && { colors: COLORS[grade] })}
      foot={saved && (
        <p className="foot">
          <button type="button" onClick={() => setSwapping(true)}>Put it on Mt. Rushmore</button>
        </p>
      )}
    >
      {grade ? (
        <div className="grade">
          <p ref={stamp} className="stamp" aria-label={`Grade ${sayGrade(grade)}`}><GradeMark grade={grade} /></p>
          <GradeSlider
            grade={grade}
            onSlide={setSliding}
            onChoose={(chosen) => {
              setSliding(null);
              place(show.name, { grade: chosen });
            }}
          />
        </div>
      ) : (
        <p className="on-four">On Mt. Rushmore</p>
      )}
      {swapping && (
        <SwapDialog
          show={show}
          four={board.four.flatMap((name) => shows.find((other) => other.name === name) ?? [])}
          onSwap={(four) => place(show.name, { four })}
          onClose={() => setSwapping(false)}
        />
      )}
    </Details>
  );
}
