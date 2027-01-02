import { useState } from "react";
import { FIRST_CHAPTERS, MOST_CHAPTERS } from "../../lib/club";
import { type Choice, SeasonBoxes } from "./season-boxes";

/** How much of a manga the club reads. Most are far too long for one go, so it's up to a chapter unless they want all of it. */
function ChapterBoxes({ value, onChange }: { value: Choice; onChange: (next: Choice) => void }) {
  const { upTo } = value;
  /** What's in the box, also while it's empty. */
  const [typed, setTyped] = useState(`${upTo ?? FIRST_CHAPTERS}`);
  const box = (key: string, label: string, about: string, isOn: boolean, next: number | null) => (
    <label>
      <input type="radio" name="chapters" value={key} checked={isOn} onChange={() => { if (next !== null) setTyped(`${next}`); onChange({ ...value, upTo: next }); }} />
      <span><strong>{label}</strong><small>{about}</small></span>
    </label>
  );
  return (
    <fieldset className="which-season">
      <legend>How much are you reading?</legend>
      {box("part", "Up to a chapter", "Pick the next part after that", upTo !== null, Number(typed) || FIRST_CHAPTERS)}
      {box("all", "All of it", "Everything that’s out", upTo === null, null)}
      {upTo !== null && (
        <label className="up-to">
          Stop after chapter
          <input type="number" inputMode="numeric" min={1} max={MOST_CHAPTERS} required value={typed} onChange={({ target }) => {
            setTyped(target.value);
            if (target.value && target.validity.valid) onChange({ ...value, upTo: Number(target.value) });
          }} />
        </label>
      )}
    </fieldset>
  );
}

/** Which part of it the club does: a season of an anime, or some chapters of a manga. */
export const PartBoxes = ({ isManga, isKept = false, ...rest }: { isManga: boolean; value: Choice; isKept?: boolean; onChange: (next: Choice) => void }) =>
  isManga ? <ChapterBoxes key={rest.value.anime.id} {...rest} /> : <SeasonBoxes isKept={isKept} {...rest} />;
