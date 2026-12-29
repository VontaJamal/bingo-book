import { type FormEvent, useState } from "react";
import { endIn, fromBox, MOST_DAYS, sayWhen, toBox } from "../../lib/club";

const DAYS = { days: 1, weeks: 7, months: 30 };
const toDays = (data: FormData) => Math.round(Number(data.get("count")) * (DAYS[data.get("unit") as keyof typeof DAYS] ?? 1));

/** How long everyone gets to watch. It says which day that is. */
export function LengthBoxes({ days, label }: { days: number; label: string }) {
  const isWeeks = days % 7 === 0;
  // Set once, so a page that updates itself doesn't undo what someone is choosing.
  const [first] = useState({ count: isWeeks ? days / 7 : days, unit: isWeeks ? "weeks" : "days" });
  const [at, setAt] = useState(() => endIn(days));
  const update = ({ currentTarget }: FormEvent<HTMLElement>) => {
    const form = currentTarget.closest("form");
    if (!form) return;
    const next = toDays(new FormData(form));
    (form.elements.namedItem("count") as HTMLInputElement).setCustomValidity(next > MOST_DAYS ? "A year is the most." : "");
    if (next >= 1 && next <= MOST_DAYS) setAt(endIn(next));
  };
  return (
    <fieldset className="length" onInput={update}>
      <legend>{label}</legend>
      <input type="number" name="count" aria-label="How many" defaultValue={first.count} min={1} max={MOST_DAYS} required />
      <select name="unit" aria-label="Days, weeks or months" defaultValue={first.unit}>
        <option value="days">days</option>
        <option value="weeks">weeks</option>
        <option value="months">months</option>
      </select>
      <p role="status">Finish by {sayWhen(at)}.</p>
    </fieldset>
  );
}

/** What's in the boxes above. */
export function readLength(form: HTMLFormElement): { days: number; endsAt: string } {
  const days = toDays(new FormData(form));
  return { days, endsAt: endIn(days).toISOString() };
}

const MORE = [{ days: 3, label: "3 more days" }, { days: 7, label: "1 more week" }];

/** The last day for the show they're on, with a quick way to get more time. After that day it's empty, so changing something else doesn't start it again. */
export function EndBox({ first }: { first: Date }) {
  const [today] = useState(() => new Date());
  const isOver = first <= today;
  const [value, setValue] = useState(isOver ? "" : toBox(first));
  const add = (days: number) => setValue(toBox(endIn(days, value ? fromBox(value) : today)));
  return (
    <fieldset className="last-day">
      <legend>{isOver ? "Time’s up. Want more?" : "Finish by the end of"}</legend>
      <input type="date" name="end" aria-label="Last day" value={value} min={toBox(today)} max={toBox(endIn(MOST_DAYS, today))} required={!isOver} onChange={(event) => setValue(event.target.value)} />
      {MORE.map(({ days, label }) => <button key={days} type="button" className="extra" onClick={() => add(days)}>{label}</button>)}
      <p role="status">{value && `Finish by ${sayWhen(fromBox(value))}.`}</p>
    </fieldset>
  );
}

/** The new last day, or null when they left it as it was. */
export function readEnd(form: HTMLFormElement, first: Date): string | null {
  const value = String(new FormData(form).get("end"));
  return value === "" || (first > new Date() && value === toBox(first)) ? null : fromBox(value).toISOString();
}
