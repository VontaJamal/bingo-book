import type { CSSProperties } from "react";
import { COLORS } from "../../lib/colors";
import type { Pad } from "../../lib/grade-pad";
import { GRADES } from "../../lib/rankings";
import { GradeMark } from "./grade-mark";

/** Every grade, to drop a cover on. The page only has rows for the ones with something in them. */
export function Scale({ over, pad }: { over: string; pad: Pad }) {
  return (
    <ul className="scale" data-shape={pad.shape} data-cover-on={pad.coverOn} style={{ left: pad.x, top: pad.y, width: pad.width, height: pad.height }} aria-hidden="true">
      {GRADES.map((grade) => (
        <li key={grade} data-drop={grade} data-over={over === grade || undefined} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
          <span className="on"><GradeMark grade={grade} /></span>
        </li>
      ))}
    </ul>
  );
}
