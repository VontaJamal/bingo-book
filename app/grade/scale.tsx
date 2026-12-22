import { type CSSProperties, useEffect, useRef, useState } from "react";
import { COLORS } from "../../lib/colors";
import { type Grade, GRADES } from "../../lib/rankings";
import { GradeMark, sayGrade } from "../board/grade-mark";

const LETTERS = [...new Set(GRADES.map((grade) => grade.charAt(0)))];
const toGrade = (text: string): Grade | undefined => GRADES.find((grade) => grade === text);

interface Props {
  /** The grade it has, when someone went back to it. */
  current: Grade | undefined;
  onGrade: (grade: Grade) => void;
  onBack: () => void;
  onSkip: () => void;
}

/** The whole scale, S+ to F, where one tap is the grade. It can be typed too: A, then +, − or Enter, and F by itself. */
export function Scale({ current, onGrade, onBack, onSkip }: Props) {
  const [letter, setLetter] = useState("");

  // The keys work wherever the focus is, and always do what the latest render would.
  const press = useRef<(event: KeyboardEvent) => void>(() => {});
  press.current = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const { key } = event;
    const typed = key.toUpperCase();
    if (LETTERS.includes(typed)) {
      const [only, another] = GRADES.filter((grade) => grade.startsWith(typed));
      return only && !another ? onGrade(only) : setLetter(typed);
    }
    if (key === "ArrowLeft") return onBack();
    if (key === "ArrowRight") return onSkip();
    if (key === "Escape") return setLetter("");
    const sign = key === "+" || key === "=" ? "+" : key === "-" || key === "_" ? "-" : key === "Enter" ? "" : null;
    const grade = letter && sign !== null ? toGrade(letter + sign) : undefined;
    if (!grade) return;
    event.preventDefault(); // Enter would press the focused button as well
    onGrade(grade);
  };
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press.current(event);
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, []);

  return (
    <>
      <div className="tap-scale" role="group" aria-label="Grade" data-typing={letter || undefined}>
        {LETTERS.map((group) => (
          <div key={group} data-on={group === letter || undefined}>
            {GRADES.filter((grade) => grade.startsWith(group)).map((grade) => (
              <button
                key={grade}
                type="button"
                aria-label={sayGrade(grade)}
                aria-pressed={grade === current}
                style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}
                onClick={() => onGrade(grade)}
              >
                <GradeMark grade={grade} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="typed" role="status">{letter ? `${letter}: press + or −, or Enter for a plain ${letter}` : "Or type it: A, then + or −, or Enter"}</p>
    </>
  );
}
