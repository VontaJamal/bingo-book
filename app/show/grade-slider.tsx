import { type CSSProperties, useEffect, useRef } from "react";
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
  grade: Grade;
  /** While it's being dragged, before anything is saved. */
  onSlide: (grade: Grade) => void;
  onChoose: (grade: Grade) => void;
}

/** The whole scale in one thin line, F to S+. */
export function GradeSlider({ grade, onSlide, onChoose }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const read = () => SCALE[Number(input.current?.value)] ?? grade;

  // React's onChange fires for every step on the way. The browser's own fires once, on letting go.
  useEffect(() => {
    const element = input.current;
    const choose = () => onChoose(read());
    element?.addEventListener("change", choose);
    return () => element?.removeEventListener("change", choose);
  });

  return (
    <div className="scale">
      <input
        ref={input}
        type="range"
        min={0}
        max={LAST}
        value={SCALE.indexOf(grade)}
        onChange={() => onSlide(read())}
        aria-label="Grade"
        aria-valuetext={sayGrade(grade)}
        style={{ "--track": TRACK } as CSSProperties}
      />
      <div className="letters" aria-hidden="true">
        {SCALE.map((letter, i) => letter.length === 1 && <span key={letter} style={{ left: at(i) }}>{letter}</span>)}
      </div>
    </div>
  );
}
