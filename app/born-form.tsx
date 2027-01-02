"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { bornYears, hasDay, readBorn } from "../lib/age";

const MISSING = "Pick a month, a day and a year.";
const NOT_YET = "That day hasn’t come yet. Pick another date.";
const NO_SUCH_DAY = "That month doesn’t have that day. Pick another one.";
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface Props {
  hint: string;
  isBusy: boolean;
  /** Only runs for a date that someone alive could be born in. */
  onAnswer: (month: string, day: string, year: string) => void;
  /** Hands over what to say, or "" once they change something. The page shows it in its own `#sign-in-problem`. */
  onProblem: (problem: string) => void;
  children?: ReactNode;
}

/** Asks for the date someone was born. */
export function BornForm({ hint, isBusy, onAnswer, onProblem, children }: Props) {
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [year, setYear] = useState("");
  const [wrong, setWrong] = useState<"month" | "day" | "year" | null>(null);
  const monthBox = useRef<HTMLSelectElement>(null);
  const dayBox = useRef<HTMLSelectElement>(null);
  const yearBox = useRef<HTMLSelectElement>(null);

  const change = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setWrong(null);
    onProblem("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (readBorn(month, day, year)) return onAnswer(month, day, year);
    const isWhole = month && day && year;
    const isNoDay = isWhole && !hasDay(month, day, year);
    const next = !month ? "month" : !day || isNoDay ? "day" : !year ? "year" : "month";
    setWrong(next);
    onProblem(isNoDay ? NO_SUCH_DAY : isWhole ? NOT_YET : MISSING);
    ({ month: monthBox, day: dayBox, year: yearBox })[next].current?.focus();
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
          Day
          <select name="day" value={day} onChange={change(setDay)} autoComplete="bday-day" required aria-invalid={wrong === "day" || undefined} aria-describedby="about-age sign-in-problem" ref={dayBox}>
            <option value="" disabled>Pick one</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i}>{i + 1}</option>)}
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
