import "./place.css";
import { COLORS } from "../../lib/colors";
import { GRADES } from "../../lib/rankings";
import { GradeMark, sayGrade } from "../board/grade-mark";

/** What someone thinks of a show: their grade, or that it's on their Mt. Rushmore. */
export function Place({ place }: { place: number }) {
  const grade = GRADES[place - 1];
  if (!grade) return <span className="place" data-four>Mt. Rushmore</span>;
  return <span className="place" style={{ background: COLORS[grade][0], color: COLORS[grade][1] }}><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>;
}
