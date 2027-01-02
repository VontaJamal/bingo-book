import { type KeyboardEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fromBox, toBox } from "../../lib/club";

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** How far each key goes, in days. */
const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const firstOf = (date: Date, months = 0) => new Date(date.getFullYear(), date.getMonth() + months, 1);

interface Props {
  name: string;
  label: string;
  /** A day like "2027-01-03", or "" for none yet. */
  value: string;
  min: string;
  max: string;
  onChange: (value: string) => void;
}

/** A month to pick a day from. The arrow keys go from day to day, also into the next month. */
export function Calendar({ name, label, value, min, max, onChange }: Props) {
  const grid = useRef<HTMLTableElement>(null);
  const [month, setMonth] = useState(() => firstOf(fromBox(value || min)));
  /** The one day Tab stops at. */
  const [at, setAt] = useState(value || min);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(month, i - month.getDay()));
  const weeks = [0, 1, 2, 3, 4, 5].map((week) => cells.slice(week * 7, week * 7 + 7)).filter((week) => week.some((day) => day.getMonth() === month.getMonth()));
  const inMonth = cells.filter((day) => day.getMonth() === month.getMonth()).map(toBox).filter((day) => day >= min && day <= max);
  const stop = inMonth.includes(at) ? at : inMonth[0];

  const onKeyDown = (event: KeyboardEvent) => {
    const step = KEYS[event.key];
    if (!step || !stop) return;
    event.preventDefault();
    const next = toBox(addDays(fromBox(stop), step));
    if (next < min || next > max) return;
    // The next month has to be there before its day can be focused, and before the next key.
    flushSync(() => { setAt(next); setMonth(firstOf(fromBox(next))); });
    grid.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
  };

  const turn = (way: 1 | -1) => (
    <button type="button" className="turn" aria-label={way > 0 ? "Next month" : "Earlier month"} disabled={way > 0 ? toBox(firstOf(month, 1)) > max : toBox(month) <= min} onClick={() => setMonth(firstOf(month, way))}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="5"><path d={way > 0 ? "M8 3l10 10L8 23" : "M18 3L8 13l10 10"} /></svg>
    </button>
  );

  return (
    <div className="calendar" role="group" aria-label={label}>
      <input type="hidden" name={name} value={value} />
      <p>{turn(-1)}<strong aria-live="polite">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</strong>{turn(1)}</p>
      <table ref={grid} onKeyDown={onKeyDown}>
        <thead><tr>{WEEK.map((day) => <th key={day} scope="col" abbr={day}>{day.slice(0, 2)}</th>)}</tr></thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={toBox(week[0]!)}>
              {week.map((day) => {
                const box = toBox(day);
                if (day.getMonth() !== month.getMonth()) return <td key={box} />;
                return (
                  <td key={box}>
                    <button type="button" tabIndex={box === stop ? 0 : -1} disabled={box < min || box > max} aria-pressed={box === value} aria-label={day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} onClick={() => { setAt(box); onChange(box); }}>{day.getDate()}</button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
