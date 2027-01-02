"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { bornYears, readBorn } from "../lib/age";

const MISSING = "Pick a month and a year.";
const NOT_YET = "That month hasn’t come yet. Pick another one.";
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
  const [wrong, setWrong] = useState<"month" | "year" | null>(null);
  const monthBox = useRef<HTMLSelectElement>(null);
  const yearBox = useRef<HTMLSelectElement>(null);

  const change = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setWrong(null);
    onProblem("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (readBorn(month, year)) return onAnswer(month, year);
    const next = month && !year ? "year" : "month";
    setWrong(next);
    onProblem(month && year ? NOT_YET : MISSING);
    (next === "year" ? yearBox : monthBox).current?.focus();
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="born">
        <label>
          Month
          <select name="month" value={month} onChange={change(setMonth)} autoComplete="bday-month" required aria-invalid={wrong === "month" || undefined} aria-describedby="about-age sign-in-problem" ref={monthBox}>
            <option value="" disabled>Pick one</option>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
        <label>
          Year
          <select name="year" value={year} onChange={change(setYear)} autoComplete="bday-year" required aria-invalid={wrong === "year" || undefined} aria-describedby="about-age sign-in-problem" ref={yearBox}>
            <option value="" disabled>Pick one</option>
            {bornYears().map((one) => <option key={one}>{one}</option>)}
          </select>
        </label>
      </div>
      <p id="about-age">{hint}</p>
      <button type="submit" className="go" disabled={isBusy}>Next</button>
      {children}
    </form>
  );
}
