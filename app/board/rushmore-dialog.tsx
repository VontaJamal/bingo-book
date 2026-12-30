import { animate, spring, stagger } from "animejs";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Cover, Whole } from "../../lib/board";
import { type Franchise, toWhole } from "../../lib/franchise";
import type { Show } from "../../lib/shows";
import { useSide } from "../side";
import { calm } from "./calm";
import { findFranchise } from "./find-franchise";
import { Poster } from "./poster";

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
  /** Asks what a show stands for before `onSwap`. Without this, one that goes up is there for its whole franchise. */
  asks?: boolean;
  /** For a show that's up there already. It asks too. */
  onStand?: (as: Whole | null) => void;
  onClose: () => void;
}

/** Everything a show belongs to: a franchise, or null when it's the only one. Undefined while it's looking. */
function useFranchise(show: Show): Franchise | null | undefined {
  // A manga goes up by itself.
  const isManga = useSide() === "manga";
  const [franchise, setFranchise] = useState<Franchise | null | undefined>(isManga ? null : undefined);

  useEffect(() => {
    if (isManga) return;
    const controller = new AbortController();
    void findFranchise(show, controller.signal).then((found) => { if (!controller.signal.aborted) setFranchise(found); });
    return () => controller.abort();
  }, [show.name]);

  return franchise;
}

/**
 * Putting a show on Mt. Rushmore. It goes up as its whole franchise, and the only question is which
 * show comes down when there's no room. Changing what one stands for asks one question at a time:
 * the whole franchise or just this one, and which cover. A question with only one answer is skipped.
 */
export function RushmoreDialog({ show, four, spot, whole, onSwap, asks = false, onStand, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const franchise = useFranchise(show);
  const [chosen, setChosen] = useState<Step | null>(null);
  const [isWhole, setIsWhole] = useState(!!whole || show.id === null || !(asks || onStand));
  const [cover, setCover] = useState<Cover | null>(whole?.cover ?? show.cover);
  const [picked, setPicked] = useState(spot ?? -1);
  const leaving = four[picked];

  const isAsking = asks || !!onStand;
  // Only the cover is a question for a franchise from the list, which is always whole, and for one that's whole already.
  const first: Step = franchise === undefined ? "looking" : franchise === null ? (onStand ? "alone" : "spot") : !isAsking ? "spot" : show.id === null || whole ? "cover" : "scope";
  const step = chosen ?? first;
  const as = isWhole && franchise ? toWhole(franchise, cover) : null;

  /** It may be done before it ever opened. */
  const close = () => (dialog.current?.open ? dialog.current.close() : onClose());
  // Until there are four, nothing has to come down.
  const hasRoom = !onStand && four.length < 4;
  const isDone = step === "spot" && hasRoom;
  const finish = (next: Whole | null) => {
    if (onStand) onStand(next);
    else onSwap?.(four.length, next);
    close();
  };

  useEffect(() => {
    if (isDone) return finish(as);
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
              <button type="button" onClick={() => { setIsWhole(true); setChosen("cover"); }}>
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
            {show.id !== null && (whole
              ? <button type="button" onClick={() => finish(null)}>Just {oneOf(franchise, show)}</button>
              : <button type="button" onClick={() => setChosen("scope")}>Back</button>)}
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
