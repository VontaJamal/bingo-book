"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { readBorn } from "../lib/age";

const WRONG = "Pick a month, and type the year with 4 numbers, like 1998.";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface Props {
  hint: string;
  isBusy: boolean;
  /** Only runs for a month that someone alive could be born in. */
  onAnswer: (month: string, year: string) => void;
  /** Hands over what to say, or "" once they change something. The page shows it in its own `#sign-in-problem`. */
  onProblem: (problem: string) => void;
  children?: ReactNode;
}

/** Asks which month and year someone was born. */
export function BornForm({ hint, isBusy, onAnswer, onProblem, children }: Props) {
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const monthBox = useRef<HTMLSelectElement>(null);
  const yearBox = useRef<HTMLInputElement>(null);

  const change = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setIsWrong(false);
    onProblem("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (readBorn(month, year)) return onAnswer(month, year);
    setIsWrong(true);
    onProblem(WRONG);
    (month ? yearBox : monthBox).current?.focus();
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="born">
        <label>
          Month
          <select name="month" value={month} onChange={change(setMonth)} autoComplete="bday-month" required aria-invalid={(isWrong && !month) || undefined} aria-describedby="about-age sign-in-problem" ref={monthBox}>
            <option value="" disabled>Pick one</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
        <label>
          Year
          <input name="year" value={year} onChange={change(setYear)} inputMode="numeric" autoComplete="bday-year" maxLength={4} enterKeyHint="next" required aria-invalid={(isWrong && !!month) || undefined} aria-describedby="about-age sign-in-problem" ref={yearBox} />
        </label>
      </div>
      <p id="about-age">{hint}</p>
      <button type="submit" className="go" disabled={isBusy}>Next</button>
      {children}
    </form>
  );
}
