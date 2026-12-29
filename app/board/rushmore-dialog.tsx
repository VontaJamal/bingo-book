import { animate, spring, stagger } from "animejs";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Cover, Whole } from "../../lib/board";
import { startsWith } from "../../lib/catalog";
import { fetchFranchise, type Franchise, isFranchise, type Part, toWhole } from "../../lib/franchise";
import { factsFor, type Show, toLarge } from "../../lib/shows";
import { useSide } from "../side";
import { calm } from "./calm";
import { Poster } from "./poster";

/** After this long, it goes on with what it knows. */
const PATIENCE_MS = 6000;
/** Most answers are in before this, so there's no need to say it's looking. */
const QUIET_MS = 700;

type Step = "looking" | "alone" | "scope" | "cover" | "spot";

interface Props {
  show: Show;
  four: Show[];
  /** The place it was dropped on, when it was dropped on one. */
  spot?: number;
  /** What it stands for up there already. */
  whole?: Whole | undefined;
  /** For a show that's going up. `as` is null when it's just this anime. */
  onSwap?: (spot: number, as: Whole | null) => void;
  /** For a show that's up there already. */
  onStand?: (as: Whole | null) => void;
  onClose: () => void;
}

/** What the site has saved about a show's franchise, for when AniList can't be asked. */
function savedFranchise(show: Show): Franchise | null {
  const facts = factsFor(show.name);
  if (!facts || facts.related.length === 0) return null;
  const parts: Part[] = facts.related.map(({ id, title, year, format, cover }) => ({
    id, title, year, format, cover: { id, title, large: cover, extraLarge: toLarge(cover), color: null },
  }));
  if (show.id !== null && show.cover) parts.unshift({ id: show.id, title: show.label, year: facts.year, format: facts.format, cover: show.cover });
  return { label: show.label, parts };
}

const sameTitle = (a: string, b: string) => startsWith(a, b) && startsWith(b, a);

/** Everything a show belongs to: a franchise, or null when it's the only one. Undefined while it's looking. */
function useFranchise(show: Show): Franchise | null | undefined {
  // A manga goes up by itself.
  const isManga = useSide() === "manga";
  const [saved] = useState(() => savedFranchise(show));
  const [franchise, setFranchise] = useState<Franchise | null | undefined>(isManga ? null : show.id === null ? saved : undefined);

  useEffect(() => {
    const { id } = show;
    if (id === null || isManga) return;
    const settle = (found: Franchise | null) =>
      setFranchise((now) => (now === undefined ? found && isFranchise(found, id) ? found : null : now));
    const controller = new AbortController();
    const timer = setTimeout(() => settle(saved), PATIENCE_MS);
    fetchFranchise(id, controller.signal).then(
      (found) => settle(sameTitle(found.label, show.label) ? { ...found, label: show.label } : found),
      () => !controller.signal.aborted && settle(saved),
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [show.name]);

  return franchise;
}

/**
 * Putting a show on Mt. Rushmore, one question at a time: the whole franchise or just
 * this one, which cover stands for it, and which show comes down. A question with only
 * one answer is skipped.
 */
export function RushmoreDialog({ show, four, spot, whole, onSwap, onStand, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const franchise = useFranchise(show);
  const [chosen, setChosen] = useState<Step | null>(null);
  const [isWhole, setIsWhole] = useState(!!whole || show.id === null);
  const [cover, setCover] = useState<Cover | null>(whole?.cover ?? show.cover);
  const [picked, setPicked] = useState(spot ?? -1);
  const leaving = four[picked];

  // A franchise from the list is always whole, so for that one only the cover is a question.
  const first: Step = franchise === undefined ? "looking" : franchise === null ? (onStand ? "alone" : "spot") : show.id === null ? "cover" : "scope";
  const step = chosen ?? first;
  const as = isWhole && franchise ? toWhole(franchise, cover) : null;

  /** It may be done before it ever opened. */
  const close = () => (dialog.current?.open ? dialog.current.close() : onClose());
  // Until there are four, nothing has to come down.
  const hasRoom = !onStand && four.length < 4;
  const isDone = step === "spot" && hasRoom;
  const finish = (next: Whole | null) => {
    if (!onStand && !hasRoom) return setChosen("spot");
    if (onStand) onStand(next);
    else onSwap?.(four.length, next);
    close();
  };

  useEffect(() => {
    if (isDone) return finish(null);
    const open = () => { if (!dialog.current?.open) dialog.current?.showModal(); };
    if (step !== "looking") return open();
    const timer = setTimeout(open, QUIET_MS);
    return () => clearTimeout(timer);
  }, [step]);
  useLayoutEffect(() => {
    dialog.current?.scrollTo(0, 0);
    const panels = dialog.current?.querySelectorAll("li");
    if (panels?.length && !calm()) animate(panels, { x: [60, 0], opacity: [0, 1], delay: stagger(Math.min(60, 420 / panels.length)), ease: spring({ stiffness: 300, damping: 24 }) });
  }, [step]);

  return (
    <dialog ref={dialog} closedby="any" className="swap" aria-labelledby="swap" onClose={onClose}>
      {(step === "looking" || isDone) && (
        <>
          <h2 id="swap">{show.label}</h2>
          <p role="status">Looking for the rest of the franchise…</p>
        </>
      )}

      {step === "alone" && (
        <>
          <h2 id="swap">{show.label} is the only one</h2>
          <p>There’s no other season, film or spinoff of it.</p>
        </>
      )}

      {step === "scope" && franchise && (
        <>
          <h2 id="swap">The whole franchise, or just this one?</h2>
          <ul className="scope">
            <li>
              <button type="button" aria-pressed={whole ? true : undefined} onClick={() => { setIsWhole(true); setChosen("cover"); }}>
                <span className="fan">
                  {[...franchise.parts].sort((a, b) => Number(b.id === show.id) - Number(a.id === show.id)).slice(0, 3).map((part) => (
                    <span key={part.id} className="art"><Poster show={{ label: part.title, cover: part.cover }} /></span>
                  ))}
                </span>
                <strong>The whole franchise</strong>
                <span className="name">All of {franchise.label}: {franchise.parts.length} shows, films and specials</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                aria-pressed={onStand && !whole ? true : undefined}
                onClick={() => {
                  setIsWhole(false);
                  finish(null);
                }}
              >
                <span className="fan"><span className="art"><Poster show={{ label: show.label, cover: franchise.parts.find(({ id }) => id === show.id)?.cover ?? show.cover }} big /></span></span>
                <strong>Just this one</strong>
                <span className="name">{oneOf(franchise, show)}</span>
              </button>
            </li>
          </ul>
        </>
      )}

      {step === "cover" && franchise && (
        <>
          <h2 id="swap">Which cover stands for {franchise.label}?</h2>
          <p>All of these count.</p>
          <ul className="covers">
            {franchise.parts.map((part) => (
              <li key={part.id}>
                <button type="button" aria-pressed={part.id === cover?.id} onClick={() => setCover(part.cover)}>
                  <span className="art"><Poster show={{ label: part.title, cover: part.cover }} /></span>
                  <span className="name">{part.title}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="go" disabled={!cover} onClick={() => finish(as)}>Use this cover</button>
            {show.id !== null && <button type="button" onClick={() => setChosen("scope")}>Back</button>}
          </div>
        </>
      )}

      {step === "spot" && !hasRoom && (
        <>
          <h2 id="swap">Which one comes down?</h2>
          <p>{as?.label ?? show.label} takes its place on Mt. Rushmore, and the one you pick goes to S.</p>
          <ul>
            {four.map((one, i) => (
              <li key={one.name}>
                <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
                  <span className="art"><Poster show={one} big /></span>
                  <span className="name">{one.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="go" disabled={!leaving} onClick={() => { onSwap?.(picked, as); close(); }}>
              {leaving ? `Take down ${leaving.label}` : "Take it down"}
            </button>
            {franchise && <button type="button" onClick={() => setChosen(isWhole ? "cover" : first)}>Back</button>}
          </div>
        </>
      )}

      <button type="button" className="quiet" onClick={close}>{step === "alone" ? "Close" : "Leave it as it is"}</button>
    </dialog>
  );
}

/** "Bleach, 2004" */
function oneOf(franchise: Franchise, show: Show): string {
  const part = franchise.parts.find(({ id }) => id === show.id);
  return [part?.title ?? show.label, part?.year].filter(Boolean).join(", ");
}
