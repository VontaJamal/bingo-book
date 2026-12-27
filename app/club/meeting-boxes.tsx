import { type FormEvent, useState } from "react";
import { MOST_DAYS, MOST_MEMBERS, MOST_VIDEO, meetingIn, readVideo, sayMeeting, sayZone, toBox, toTime, USUAL_MEMBERS } from "../../lib/club";

const DAYS = { days: 1, weeks: 7, months: 30 };
const toDays = (data: FormData) => Math.round(Number(data.get("count")) * (DAYS[data.get("unit") as keyof typeof DAYS] ?? 1));

export const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** How long everyone gets to watch, and the time of day they meet when it's over. It says when that is. */
export function LengthBoxes({ days, last, label }: { days: number; last?: Date; label: string }) {
  const isWeeks = days % 7 === 0;
  // Set once, so a page that updates itself doesn't undo what someone is choosing.
  const [first] = useState({ count: isWeeks ? days / 7 : days, unit: isWeeks ? "weeks" : "days", time: last ? toTime(last) : "20:00" });
  const [at, setAt] = useState(() => meetingIn(days, first.time));
  const update = ({ currentTarget }: FormEvent<HTMLElement>) => {
    const form = currentTarget.closest("form");
    if (!form) return;
    const data = new FormData(form);
    const next = toDays(data);
    (form.elements.namedItem("count") as HTMLInputElement).setCustomValidity(next > MOST_DAYS ? "A year is the most." : "");
    if (next >= 1 && next <= MOST_DAYS && data.get("time")) setAt(meetingIn(next, String(data.get("time"))));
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
      <label className="time">Then meet at<input type="time" name="time" defaultValue={first.time} required /></label>
      <p role="status">You’ll meet {sayMeeting(at)}, your time.</p>
    </fieldset>
  );
}

/** What's in the boxes above. */
export function readLength(form: HTMLFormElement): { days: number; meetsAt: string } {
  const data = new FormData(form);
  const days = toDays(data);
  return { days, meetsAt: meetingIn(days, String(data.get("time"))).toISOString() };
}

/** The day and time of one meeting, in the time where they are. */
export function WhenBox({ first }: { first: Date }) {
  const [value] = useState(() => toBox(first));
  const [min] = useState(() => toBox(new Date()));
  return <label>Meeting, in {sayZone(first)}<input type="datetime-local" name="when" defaultValue={value} min={min} required /></label>;
}

/** Who can join, how many, and the video call. */
export function GroupBoxes({ isPublic, most = USUAL_MEMBERS, video = "" }: { isPublic?: boolean; most?: number; video?: string }) {
  return (
    <>
      <fieldset className="who-can">
        <legend>Who can join?</legend>
        <label><input type="radio" name="public" value="no" defaultChecked={isPublic === false} required />Private: only people with your invite link</label>
        <label><input type="radio" name="public" value="yes" defaultChecked={isPublic === true} />Open: anyone can find it in the Village and join</label>
      </fieldset>
      <label className="most">
        How many people at most?
        <input type="number" name="most" defaultValue={most} min={2} max={MOST_MEMBERS} required />
        <small>With you. Up to {MOST_MEMBERS}.</small>
      </label>
      <label className="video">
        Video link for the meeting
        <input name="video" defaultValue={video} maxLength={MOST_VIDEO} inputMode="url" autoComplete="off" spellCheck={false} placeholder="meet.google.com/abc" onChange={({ currentTarget }) => currentTarget.setCustomValidity(readVideo(currentTarget.value) === null ? "That doesn’t look like a link." : "")} />
        <small>Optional. The club gets it when it’s time to meet.</small>
      </label>
    </>
  );
}

export function readGroup(form: HTMLFormElement): { isPublic: boolean; most: number; video: string } {
  const data = new FormData(form);
  return { isPublic: data.get("public") === "yes", most: Number(data.get("most")), video: String(data.get("video") ?? "") };
}
