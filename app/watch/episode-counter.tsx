import { useSide } from "../side";
import { useId, useState } from "react";
import { MOST_EPISODES, toEpisode } from "../../lib/watching";

interface Props {
  title: string;
  episode: number;
  /** Null when nobody knows, or not yet. */
  total: number | null;
  /** What that episode is called, when it's known. */
  name: string | undefined;
  /** Which one that is when all the seasons are counted together. */
  inAll: number | null;
  /** What else is out, and when the next one comes. */
  next: string | null;
  onChange: (episode: number) => void;
  /** Another season comes after the last episode. */
  goesOn?: boolean;
  /** Given an episode past the last one: the next one, or one that was typed in. */
  onPast?: ((episode: number, isTyped: boolean) => void) | undefined;
}

/** The last episode someone watched: one more, one less, or any number typed in. */
export function EpisodeCounter({ title, episode, total, name, inAll, next, onChange, goesOn = false, onPast }: Props) {
  /** What's being typed. It counts when they leave the box, so "12" doesn't pass through 1. */
  const [typed, setTyped] = useState<string | null>(null);
  const id = useId();
  const isManga = useSide() === "manga";
  const change = (next: number, isTyped = false) => {
    setTyped(null);
    if (onPast && total !== null && next > total) return onPast(next, isTyped);
    const to = toEpisode(next, total);
    if (to !== episode) onChange(to);
  };

  return (
    <div className="counter">
      <label htmlFor={id}>{isManga ? "Chapters read" : "Episodes watched"}</label>
      <div>
        <button type="button" disabled={episode === 0} aria-label={`One less: ${title}`} onClick={() => change(episode - 1)}><span aria-hidden="true">−</span></button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={`${MOST_EPISODES}`.length}
          value={typed ?? episode}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setTyped(event.target.value.replace(/\D/g, ""))}
          onBlur={() => typed !== null && (typed === "" ? setTyped(null) : change(Number(typed), true))}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") setTyped(null);
          }}
        />
        {total !== null && <span className="of">of {total}</span>}
        <button type="button" disabled={!goesOn && episode >= (total ?? MOST_EPISODES)} aria-label={`One more: ${title}`} onClick={() => change(episode + 1)}><span aria-hidden="true">+</span></button>
      </div>
      <progress value={total ? episode : 0} max={total || 1} aria-hidden="true" data-unknown={total === null || undefined} />
      {/* The name's line is always there, so what's under it stays put. */}
      <div className="about-it">
        <p className="name" title={name} aria-hidden="true">{episode === 0 ? "Not started yet" : name && `“${name}”`}</p>
        {inAll !== null && <p className="next">Episode {inAll} counting every season</p>}
        {next && <p className="next">{next}</p>}
      </div>
      <span className="sr-only" role="status">{episode}{total !== null && ` of ${total}`} {isManga ? "read" : "watched"}{name && `, “${name}”`}{inAll !== null && `, episode ${inAll} counting every season`}</span>
    </div>
  );
}
