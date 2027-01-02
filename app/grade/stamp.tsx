import type { Ref } from "react";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import { GradeMark, sayGrade } from "../board/grade-mark";

/** A grade, stamped on a cover. */
export function Stamp({ grade, ref }: { grade: Grade | undefined; ref?: Ref<HTMLParagraphElement> }) {
  if (!grade) return null;
  const [background, color] = COLORS[grade];
  return <p ref={ref} className="stamped" style={{ background, color }} aria-label={sayGrade(grade)}><GradeMark grade={grade} /></p>;
}
