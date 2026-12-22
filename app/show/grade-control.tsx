import { animate } from "animejs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Board, Drop, Whole } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { GradeMark, print, sayGrade } from "../board/grade-mark";
import { RushmoreDialog } from "../board/rushmore-dialog";
import { GradeSlider } from "./grade-slider";

interface Props {
  show: Show;
  board: Board;
  place: (name: string, to: Drop) => void;
  stand: (name: string, as: Whole | null) => void;
  /** Only for anime picked from the catalog. The shows on the list stay on it. */
  onForget?: () => void;
}

/**
 * A show's grade. It stays put until someone asks to change it, and nothing is
 * saved until they say so. An anime without a grade starts out asking for one.
 */
export function GradeControl({ show, board, place, stand, onForget }: Props) {
  const saved = board.grades[show.name];
  const was = board.was[show.name];
  const [isChanging, setIsChanging] = useState(false);
  const [picked, setPicked] = useState<Grade | null>(null);
  const [justSaved, setJustSaved] = useState<"new" | "changed" | null>(null);
  const stamp = useRef<HTMLParagraphElement>(null);
  const choose = useRef<HTMLDivElement>(null);

  // The stamp lands on arrival, and again each time a new grade is saved.
  useEffect(() => {
    if (stamp.current && !calm()) animate(stamp.current, { scale: [1.6, 1], opacity: [0, 1], duration: 380, ease: "outExpo" });
  }, [saved]);

  // On a phone, the buttons can open below the screen.
  useEffect(() => {
    if (isChanging) choose.current?.scrollIntoView({ block: "nearest" });
  }, [isChanging]);

  if (board.four.includes(show.name)) return <OnRushmore show={show} board={board} stand={stand} />;

  const isOpen = isChanging || !saved;
  const grade = (isOpen && picked) || saved;
  const [ground, text] = grade ? COLORS[grade] : ["var(--line)", "var(--page)"];

  const close = () => {
    setIsChanging(false);
    setPicked(null);
  };
  const save = (next: Grade) => {
    setJustSaved(saved ? "changed" : "new");
    place(show.name, { grade: next });
    close();
  };

  return (
    <>
      <div className="grade">
        <p ref={stamp} className="stamp" style={{ background: ground, color: text }} aria-label={grade ? `Grade ${sayGrade(grade)}` : "No grade yet"}>
          {grade ? <GradeMark grade={grade} /> : <span aria-hidden="true">?</span>}
        </p>
        {isOpen ? (
          <GradeSlider grade={grade} old={saved} onSlide={setPicked} />
        ) : (
          <button type="button" className="quiet" onClick={() => setIsChanging(true)}>Change grade</button>
        )}
      </div>
      {isOpen && (
        <div ref={choose} className="choose">
          <button type="button" className="save" disabled={!picked || picked === saved} onClick={() => picked && save(picked)}>
            {picked && picked !== saved ? `Save ${print(picked)}` : "Pick a grade"}
          </button>
          {saved && <button type="button" className="quiet" onClick={close}>Keep {print(saved)}</button>}
          {!saved && onForget && <button type="button" className="quiet" onClick={onForget}>I haven’t seen it</button>}
        </div>
      )}
      <p className="where" role="status">
        {justSaved === "new" && !isOpen && <>It’s in your rankings. <Link href={`/#${encodeURIComponent(show.name)}`}>See it there</Link></>}
        {was && !isOpen && (
          <>It was {print(was)} before. <button type="button" className="quiet" onClick={() => save(was)}>Put it back</button></>
        )}
      </p>
    </>
  );
}

/** What a show on Mt. Rushmore is there for, and a way to change that. */
function OnRushmore({ show, board, stand }: Pick<Props, "show" | "board" | "stand">) {
  const [asking, setAsking] = useState(false);
  const whole = board.whole?.[show.name];
  const isWhole = whole || show.id === null;
  return (
    <>
      <p className="on-four">On Mt. Rushmore</p>
      <p className="where">
        {isWhole ? `For all of ${whole?.label ?? show.label}. ` : "For this anime only. "}
        <button type="button" className="quiet" onClick={() => setAsking(true)}>{show.id === null ? "Change the cover" : "Change that"}</button>
      </p>
      {asking && <RushmoreDialog show={show} four={[]} whole={whole} onStand={(as) => stand(show.name, as)} onClose={() => setAsking(false)} />}
    </>
  );
}

/** What hardly ever gets used, as small links at the end of the page. */
export function RareActions({ show, shows, board, place, onForget }: Props & { shows: Show[] }) {
  const [asking, setAsking] = useState(false);
  const [justUp, setJustUp] = useState(false);
  if (justUp && board.four.includes(show.name)) {
    return <div className="foot"><p className="where" role="status">It’s on Mt. Rushmore now. <Link href="/">See it there</Link></p></div>;
  }
  if (!board.grades[show.name]) return null;
  return (
    <>
      <div className="foot">
        <button type="button" className="quiet" onClick={() => setAsking(true)}>Put it on Mt. Rushmore</button>
        {onForget && <button type="button" className="quiet" onClick={onForget}>Take it out of my rankings</button>}
      </div>
      {asking && (
        <RushmoreDialog
          show={show}
          four={board.four.flatMap((name) => shows.find((other) => other.name === name) ?? [])}
          onSwap={(four, as) => {
            place(show.name, { four, as });
            setJustUp(true);
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}
