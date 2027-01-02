import "../../watch/watch.css";
import { type CSSProperties, useState } from "react";
import { type ClubShow, sayPace, wordsFor } from "../../../lib/club";
import { COLORS } from "../../../lib/colors";
import { type Grade, GRADES } from "../../../lib/rankings";
import { GradeMark, print, sayGrade } from "../../board/grade-mark";
import { SideContext } from "../../side";
import { type Undoable, UndoBar } from "../../undo-bar";
import { Place } from "../../village/place";
import { EpisodeCounter } from "../../watch/episode-counter";
import { useMine } from "./use-live";

const LETTERS = [...new Set(GRADES.map((grade) => grade.charAt(0)))];

/** "a B", or "an A". */
const withA = (grade: Grade) => `${/^[ASF]/.test(grade) ? "an" : "a"} ${print(grade)}`;
/** What they said about it before, for asking if that still fits. */
const sayPlace = (place: number) => (GRADES[place - 1] ? withA(GRADES[place - 1]!) : "on your Mt. Rushmore");

interface PadProps {
  show: ClubShow;
  /** The grade it had before this part. One tap keeps it. */
  before: number | null;
  onKeep: () => void;
  onGrade: (grade: Grade) => void;
  onBack: (() => void) | null;
}

/** The whole scale. One tap is the grade. */
function GradePad({ show: { title, isManga, isWhole, upTo }, before, onKeep, onGrade, onBack }: PadProps) {
  const ask = before !== null ? `Still ${sayPlace(before)}?` : `What grade does it get${upTo === null ? "" : " so far"}?`;
  return (
    <div className="grade-pad" role="group" aria-label={`Grade ${title}`}>
      <p className="ask-grade">{upTo === null ? "You finished it." : `You read up to chapter ${upTo}.`} <span className="inline-block">{ask}</span></p>
      {before !== null && <p className="keep-grade"><button type="button" className="go" onClick={onKeep}>Still {sayPlace(before)}</button><span>Or pick a new grade:</span></p>}
      <div>
        {LETTERS.map((letter) => (
          <div key={letter}>
            {GRADES.filter((grade) => grade.startsWith(letter)).map((grade) => (
              <button key={grade} type="button" aria-label={sayGrade(grade)} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties} onClick={() => onGrade(grade)}><GradeMark grade={grade} /></button>
            ))}
          </div>
        ))}
      </div>
      <p className="note">{before !== null ? "A new grade changes it in your manga rankings and in the parts you already read. Then you see what everyone else said." : <>It goes in your {isManga && "manga "}rankings{isWhole && ` as ${title}`}. Then you see what everyone else gave it.</>}</p>
      {onBack && <button type="button" className="quiet" onClick={onBack}>I’m not done yet</button>}
    </div>
  );
}

/** The next thing to do with the show: start it, count an episode, and at the end grade it, right here. Every tap can be undone. Only they see which episode they're on. The page with the grades already says the grade. */
export function Watching({ show, endsAt, hasGraded, saysGrade = true }: { show: ClubShow; endsAt: string; hasGraded: boolean; saysGrade?: boolean }) {
  const { place, steps, chapters, isAgain, isDue, giveGrade, keepGrade, isDone, isReady } = useMine(show);
  const words = wordsFor(show.isManga);
  const [last, setLast] = useState<Undoable | null>(null);
  const [unfinish, setUnfinish] = useState<(() => void) | null>(null);
  const { episode, next: step } = steps;

  const finish = () => {
    const putBack = steps.finish();
    setLast(null); // The way back is under the grades, where it doesn't cover them.
    setUnfinish(() => () => { putBack(); setUnfinish(null); });
  };
  const grade = (to: Grade) => setLast({ text: `${show.title} is in your rankings`, undo: giveGrade(to), link: { href: show.isManga ? "/manga" : "/rankings", text: "See it" } });
  const keep = () => setLast({ text: `Still ${sayPlace(place!)}`, undo: keepGrade() });
  /** Chapters go by many at a time, so the number can be typed. At the last one the way back is under the grades. */
  const readTo = (chapter: number) => {
    const putBack = chapters?.to(chapter);
    if (!putBack || chapter !== show.episodes) return;
    setLast(null);
    setUnfinish(() => () => { putBack(); setUnfinish(null); });
  };

  // With a grade there's nothing left to do, so it doesn't need the room.
  const isShort = isReady ? place !== null && !isAgain && !isDue : hasGraded;

  const next = () => {
    if (place !== null && !isAgain && !isDue) return saysGrade && <p className="mine">You gave it <Place place={place} /></p>;
    if (isDone && !isAgain) return <GradePad show={show} before={place} onKeep={keep} onGrade={grade} onBack={unfinish} />;
    const pace = sayPace(show.episodes, steps.watched, new Date(endsAt), undefined, show.isManga);
    return (
      <>
        {pace && <p className="pace">{pace}</p>}
        {(step || (chapters && episode !== null)) && <p>Only you see which {words.part} you’re on.</p>}
        {chapters && episode !== null && <SideContext value="manga"><EpisodeCounter title={show.title} episode={episode} total={show.episodes} name={undefined} inAll={null} next={null} onChange={readTo} /></SideContext>}
        <p className="do">
          {episode === null && <button type="button" className="go" onClick={() => setLast({ text: `Added to your ${show.isManga ? "reading" : "watch"} list`, undo: steps.start() })}>Start {words.doing}</button>}
          {step && (
            <button type="button" className="go" onClick={() => setLast({ text: `${step.says.charAt(0).toUpperCase()}${step.says.slice(1)} watched`, undo: step.go() })}>
              I watched {step.says}
            </button>
          )}
          <button type="button" className="quiet" onClick={finish}>{show.upTo === null ? "I finished it" : `I read up to chapter ${show.upTo}`}</button>
        </p>
      </>
    );
  };

  return (
    <div className="watching" data-done={isShort ? (saysGrade ? "says" : "") : undefined}>
      {isReady && next()}
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
