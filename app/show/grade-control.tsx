import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Board, type Drop, SPOTS, type Whole } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { GradeMark, print, sayGrade } from "../board/grade-mark";
import type { Undoable } from "../undo-bar";
import type { FavoritePick } from "../favorite/use-favorite";
import { RushmoreDialog } from "../board/rushmore-dialog";
import { SIDES, useSide } from "../side";
import { GradeSlider } from "./grade-slider";

interface Props {
  show: Show;
  board: Board;
  place: (name: string, to: Drop) => void;
  stand: (name: string, as: Whole | null) => void;
  onTakeDown: () => void;
  /** Takes it out of the rankings. */
  onForget?: () => void;
}

/**
 * A show's grade. It stays put until someone asks to change it, and nothing is
 * saved until they say so. An anime without a grade starts out asking for one.
 */
export function GradeControl({ show, board, place, stand, onTakeDown, onForget }: Props) {
  const words = SIDES[useSide()];
  const saved = board.grades[show.name];
  const was = board.was[show.name];
  const [isChanging, setIsChanging] = useState(false);
  const [picked, setPicked] = useState<Grade | null>(null);
  const [justSaved, setJustSaved] = useState<"new" | "changed" | null>(null);
  const choose = useRef<HTMLDivElement>(null);

  // On a phone, the buttons can open below the screen.
  useEffect(() => {
    if (isChanging) choose.current?.scrollIntoView({ block: "nearest" });
  }, [isChanging]);

  if (board.four.includes(show.name)) return <OnRushmore show={show} board={board} stand={stand} onTakeDown={onTakeDown} />;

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
        <p className="whose">Your grade</p>
        <p key={saved} className="stamp" style={{ background: ground, color: text }} aria-label={grade ? `Grade ${sayGrade(grade)}` : "No grade yet"}>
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
          {!saved && onForget && <button type="button" className="quiet" onClick={onForget}>{words.notDone}</button>}
        </div>
      )}
      <p className="where" role="status">
        {justSaved === "new" && !isOpen && <>It’s in your rankings. <Link href={`${words.rankings}#${encodeURIComponent(show.name)}`}>See it there</Link></>}
        {was && !isOpen && (
          <>It was {print(was)} before. <button type="button" className="quiet" onClick={() => save(was)}>Put it back</button></>
        )}
      </p>
    </>
  );
}

/** What a show on Mt. Rushmore is there for, and a way to change that. */
function OnRushmore({ show, board, stand, onTakeDown }: Pick<Props, "show" | "board" | "stand" | "onTakeDown">) {
  const [asking, setAsking] = useState(false);
  const isManga = useSide() === "manga";
  const whole = board.whole?.[show.name];
  const isWhole = whole || show.id === null;
  return (
    <>
      <p className="on-four">On your Mt. Rushmore</p>
      <p className="where">
        {!isManga && <>{isWhole ? `For all of ${whole?.label ?? show.label}. ` : "For this anime only. "}
        <button type="button" className="quiet" onClick={() => setAsking(true)}>{show.id === null ? "Change the cover" : "Change that"}</button>{" "}</>}
        <button type="button" className="quiet" onClick={onTakeDown}>Take it off</button>
      </p>
      {asking && <RushmoreDialog show={show} four={[]} whole={whole} onStand={(as) => stand(show.name, as)} onClose={() => setAsking(false)} />}
    </>
  );
}

/** A real button while there's room on Mt. Rushmore. Once it's full, a swap is rare, so then it's only a link. */
export const PutUpButton = ({ hasRoom, onClick }: { hasRoom: boolean; onClick: () => void }) => (
  <button type="button" className={hasRoom ? "seen" : "quiet"} onClick={onClick}>Put it on Mt. Rushmore</button>
);

interface PutUpProps extends Pick<Props, "show" | "board" | "place"> {
  shows: Show[];
  undo: (before: Board) => void;
  say: (what: Undoable) => void;
}

/** Puts a show they've seen on Mt. Rushmore, right under its grade. */
export function PutUp({ show, shows, board, place, undo, say }: PutUpProps) {
  const [asking, setAsking] = useState(false);
  if (board.four.includes(show.name)) return null;
  return (
    <div className="keep put-up">
      <PutUpButton hasRoom={board.four.length < SPOTS} onClick={() => setAsking(true)} />
      {asking && (
        <RushmoreDialog
          show={show}
          four={board.four.flatMap((name) => shows.find((other) => other.name === name) ?? [])}
          onSwap={(four, as) => {
            place(show.name, { four, as });
            say({ text: `${show.label} is on your Mt. Rushmore.`, undo: () => undo(board), link: { href: "/rankings", text: "See it" } });
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}

/** What hardly ever gets used, as small links at the end of the page. */
export function RareActions({ show, board, onForget, pick }: Pick<Props, "show" | "board" | "onForget"> & { pick: FavoritePick }) {
  const isUp = board.four.includes(show.name);
  if (!isUp && !board.grades[show.name]) return null;
  const favorite = pick.favorite?.show.name === show.name ? (
    <>
      <button type="button" className="quiet" onClick={() => pick.ask(show)}>{pick.favorite.why ? "Change why it’s your favorite" : "Say why it’s your favorite"}</button>
      <button type="button" className="quiet" onClick={pick.remove}>It’s not my all-time favorite</button>
    </>
  ) : (
    <button type="button" className="quiet" onClick={() => pick.ask(show)}>Make it my all-time favorite</button>
  );
  return (
    <div className="foot">
      {favorite}
      {!isUp && onForget && <button type="button" className="quiet" onClick={onForget}>Take it out of my rankings</button>}
    </div>
  );
}
