import type { CSSProperties, SyntheticEvent } from "react";
import { COLORS } from "../../lib/colors";
import { type Grade, GRADES } from "../../lib/rankings";
import { sayGrade } from "../board/grade-mark";

const SCALE = [...GRADES].reverse(); // worst on the left
const LAST = SCALE.length - 1;

/** Where a step sits along the track, allowing for the width of the handle. */
const at = (step: number) => `calc(var(--handle) / 2 + (100% - var(--handle)) * ${step / LAST})`;

const TRACK = `linear-gradient(90deg, ${SCALE.map(
  (grade, i) => `${COLORS[grade][0]} ${i === 0 ? "0" : at(i - 0.5)} ${i === LAST ? "100%" : at(i + 0.5)}`,
).join(", ")})`;

interface Props {
  /** Undefined until it has one, and then the handle waits in the middle. */
  grade: Grade | undefined;
  /** The grade it has now, marked on the line while another is picked. */
  old: Grade | undefined;
  onSlide: (grade: Grade) => void;
}

/** The whole scale in one thin line, F to S+. */
export function GradeSlider({ grade, old, onSlide }: Props) {
  const slide = (event: SyntheticEvent<HTMLInputElement>) => {
    const chosen = SCALE[Number(event.currentTarget.value)];
    if (chosen) onSlide(chosen);
  };

  return (
    <div className="scale">
      <input
        autoFocus
        type="range"
        min={0}
        max={LAST}
        value={grade ? SCALE.indexOf(grade) : Math.ceil(LAST / 2)}
        onChange={slide}
        onClick={slide} // a click right where the handle waits changes nothing, but it still picks
        aria-label="Grade"
        aria-valuetext={grade ? sayGrade(grade) : "No grade yet"}
        style={{ "--track": TRACK } as CSSProperties}
      />
      {old && <span className="old" aria-hidden="true" style={{ left: at(SCALE.indexOf(old)) }} />}
      <div className="letters" aria-hidden="true">
        {SCALE.map((letter, i) => letter.length === 1 && <span key={letter} style={{ left: at(i) }}>{letter}</span>)}
      </div>
    </div>
  );
}
