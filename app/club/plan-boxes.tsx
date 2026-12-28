import { type FormEvent, useState } from "react";
import { endIn, fromBox, MOST_DAYS, MOST_MEMBERS, sayWhen, toBox, USUAL_MEMBERS } from "../../lib/club";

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

/** The last day for the show they're on. */
export function EndBox({ first }: { first: Date }) {
  const [value] = useState(() => toBox(first));
  const [min] = useState(() => toBox(new Date()));
  return <label>Finish by the end of<input type="date" name="end" defaultValue={value} min={min} required /></label>;
}
export const readEnd = (data: FormData): string | null => (data.get("end") ? fromBox(String(data.get("end"))).toISOString() : null);

export const MostBox = ({ most = USUAL_MEMBERS }: { most?: number }) => (
  <label className="most">
    How many people at most?
    <input type="number" name="most" defaultValue={most} min={2} max={MOST_MEMBERS} required />
    <small>With you. Up to {MOST_MEMBERS}.</small>
  </label>
);
