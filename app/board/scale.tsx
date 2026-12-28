import type { CSSProperties } from "react";
import { COLORS } from "../../lib/colors";
import { GRADES } from "../../lib/rankings";
import { GradeMark } from "./grade-mark";

/** Every grade, to drop a cover on. The page only has rows for the ones with something in them. */
export function Scale({ over }: { over: string }) {
  return (
    <ul className="scale" aria-hidden="true">
      {GRADES.map((grade) => (
        <li key={grade} data-drop={grade} data-over={over === grade || undefined} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
          <span className="on"><GradeMark grade={grade} /></span>
        </li>
      ))}
    </ul>
  );
}
