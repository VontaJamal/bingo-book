import { type CSSProperties, useState } from "react";
import { type ClubShow, sayPace } from "../../../lib/club";
import { COLORS } from "../../../lib/colors";
import { type Grade, GRADES } from "../../../lib/rankings";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { type Undoable, UndoBar } from "../../undo-bar";
import { Place } from "../../village/place";
import { toAnime } from "../pick-show";
import { useMine } from "./use-live";

const LETTERS = [...new Set(GRADES.map((grade) => grade.charAt(0)))];

/** The whole scale. One tap is the grade. */
function GradePad({ title, onGrade, onBack }: { title: string; onGrade: (grade: Grade) => void; onBack: (() => void) | null }) {
  return (
    <div className="grade-pad" role="group" aria-label={`Grade ${title}`}>
      <p className="ask-grade">You finished it. What grade does it get?</p>
      <div>
        {LETTERS.map((letter) => (
          <div key={letter}>
            {GRADES.filter((grade) => grade.startsWith(letter)).map((grade) => (
              <button key={grade} type="button" aria-label={sayGrade(grade)} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties} onClick={() => onGrade(grade)}><GradeMark grade={grade} /></button>
            ))}
          </div>
        ))}
      </div>
      <p className="note">It goes in your rankings. Then you see what everyone else gave it.</p>
      {onBack && <button type="button" className="quiet" onClick={onBack}>I’m not done yet</button>}
    </div>
  );
}

/** The next thing to do with the show: start it, count an episode, and at the end grade it, right here. Every tap can be undone. Only they see which episode they're on. The page with the grades already says the grade. */
export function Watching({ show, endsAt, hasGraded, saysGrade = true }: { show: ClubShow; endsAt: string; hasGraded: boolean; saysGrade?: boolean }) {
  const { collection, name, place, episode, isDone, isReady } = useMine(show);
  const [last, setLast] = useState<Undoable | null>(null);
  const [unfinish, setUnfinish] = useState<(() => void) | null>(null);
  const { startWatching, setEpisode, setStatus, firstGrade, undo, board } = collection;
  const anime = toAnime(show);
  const isAgain = episode !== null && place !== null;

  const finish = () => {
    const putBack = setStatus([anime], "seen");
    setLast(null); // The way back is under the grades, where it doesn't cover them.
    setUnfinish(() => () => { putBack(); setUnfinish(null); });
  };
  const grade = (to: Grade) => {
    const putBack = setStatus([anime], "seen");
    firstGrade(name, to);
    setLast({ text: `${show.title} is in your rankings`, undo: () => { undo(board); putBack(); }, link: { href: "/rankings", text: "See it" } });
  };

  // With a grade there's nothing left to do, so it doesn't need the room.
  const isShort = isReady ? place !== null && !isAgain : hasGraded;

  const next = () => {
    if (place !== null && !isAgain) return saysGrade && <p className="mine">You gave it <Place place={place} /></p>;
    if (isDone && !isAgain) return <GradePad title={show.title} onGrade={grade} onBack={unfinish} />;
    const pace = sayPace(show.episodes, episode ?? 0, new Date(endsAt));
    const isCounting = episode !== null && show.episodes !== 1 && !(show.episodes !== null && episode >= show.episodes);
    return (
      <>
        {pace && <p className="pace">{pace}</p>}
        {isCounting && <p>Only you see which episode you’re on.</p>}
        <p className="do">
          {episode === null && <button type="button" className="go" onClick={() => setLast({ text: "Added to your watch list", undo: startWatching(anime) })}>Start watching</button>}
          {isCounting && (
            <button type="button" className="go" onClick={() => { setEpisode(show.id, episode + 1); setLast({ text: `Episode ${episode + 1} watched`, undo: () => setEpisode(show.id, episode) }); }}>
              I watched episode {episode + 1}
            </button>
          )}
          <button type="button" className="quiet" onClick={finish}>I finished it</button>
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
