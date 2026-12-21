import type { Grade } from "../../lib/rankings";

/** "A minus", for people who can't see the mark. */
export const sayGrade = (grade: Grade): string => grade.replace("+", " plus").replace("-", " minus");

/** "A−", with a real minus sign, for use in a sentence. */
export const print = (grade: Grade): string => grade.replace("-", "−");

/** A grade with its plus or minus drawn big enough to tell A+, A and A- apart at a glance. */
export function GradeMark({ grade }: { grade: Grade }) {
  const sign = grade.slice(1).replace("-", "−");
  return <span className="mark" aria-hidden="true">{grade.charAt(0)}{sign && <span className="sign">{sign}</span>}</span>;
}
