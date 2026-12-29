"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
import { clubPlace } from "../../../lib/club";
import { COLORS } from "../../../lib/colors";
import { type Grade, GRADES } from "../../../lib/rankings";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { Poster } from "../../board/poster";
import { Place } from "../../village/place";
import { coverOf, DEATH_NOTE } from "./samples";

const placeOf = (grade: Grade) => GRADES.indexOf(grade) + 1;
const TAPS = ["S", "A", "B", "C", "D", "F"] as const satisfies readonly Grade[];

/** Idea 1: try the best moment of a club. The others' cards are face down until you give the show a grade. */
export function Flip({ children }: { children: ReactNode }) {
  const [mine, setMine] = useState<Grade | null>(null);
  const { club, show, said } = DEATH_NOTE;
  const all = mine && clubPlace([...said.map(({ grade }) => placeOf(grade)), placeOf(mine)]);
  return (
    <main className="idea flip">
      <div className="say">
        {children}
      </div>
      <div className="table" data-open={mine !== null || undefined}>
        <div className="art cover"><Poster show={coverOf(DEATH_NOTE)} big /></div>
        <div className="try">
          <p className="club-name">{club}</p>
          <p className="ask-you">{mine ? <><span>The club gives <i>{show}</i></span> {all && <Place place={all} />}</> : <span>What would you give <i>{show}</i>?</span>}</p>
          <div className="pad" role="group" aria-label={`Grade ${show}`}>
            {TAPS.map((grade) => <button key={grade} type="button" aria-pressed={mine === grade} aria-label={sayGrade(grade)} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties} onClick={() => setMine(grade)}><GradeMark grade={grade} /></button>)}
          </div>
          <p className="hush" role="status">{mine ? "They’re all face up now." : "Three people already graded it. Give it yours to flip their cards."}</p>
        </div>
        <ul>
          {said.map(({ name, grade, take, isKage }, i) => (
            <li key={name} style={{ "--i": i } as CSSProperties}>
              <div className="card">
                <div className="back" aria-hidden={mine !== null}><span>{name}</span><small>graded it</small></div>
                <div className="face" aria-hidden={mine === null}>
                  <p className="who"><b>{name}</b>{isKage && <em>Club Kage</em>}<Place place={placeOf(grade)} /></p>
                  <blockquote>{take}</blockquote>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
