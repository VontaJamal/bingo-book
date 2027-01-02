import "./grade-pad.css";
import type { CSSProperties } from "react";
import { COLORS } from "../../lib/colors";
import { type Grade, GRADES } from "../../lib/rankings";
import { GradeMark, sayGrade } from "../board/grade-mark";

const LETTERS = [...new Set(GRADES.map((grade) => grade.charAt(0)))];

/** What the page says back, by letter. */
const REACTIONS: Record<string, string> = {
  S: "Say less.", A: "Respect.", B: "That’s fair.", C: "Mid. Got it.", D: "Ouch.", F: "Violence.",
};
export const reactionTo = (grade: Grade) => REACTIONS[grade.charAt(0)];

export const gradeColor = (grade: Grade) => ({ "--c": COLORS[grade][0], "--on": COLORS[grade][1] }) as CSSProperties;

/** Every grade to tap, best on the left. */
export const GradePad = ({ title, onGrade }: { title: string; onGrade: (grade: Grade) => void }) => (
  <>
    <p className="ends">
      <span><span className="sr-only">S+: </span>All‑timer</span>
      <span><span className="sr-only">F: </span>Want my time back</span>
    </p>
    <div className="pad" role="group" aria-label={`Grade ${title}`}>
      {LETTERS.map((letter) => (
        <div key={letter}>
          {GRADES.filter((grade) => grade.startsWith(letter)).map((grade) => (
            <button key={grade} type="button" style={gradeColor(grade)} aria-label={sayGrade(grade)} onClick={() => onGrade(grade)}><GradeMark grade={grade} /></button>
          ))}
        </div>
      ))}
    </div>
  </>
);
