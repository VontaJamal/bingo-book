import { animate, stagger } from "animejs";
import { useEffect, useRef, useState } from "react";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { Poster } from "./poster";

interface Props {
  show: Show;
  four: Show[];
  /** The place it was dropped on, when it was dropped on one. */
  spot?: number;
  onSwap: (spot: number) => void;
  onClose: () => void;
}

/** Asks which of the four comes down, because that hardly ever happens. */
export function SwapDialog({ show, four, spot, onSwap, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(spot ?? -1);
  const leaving = four[picked];

  useEffect(() => {
    dialog.current?.showModal();
    const panels = dialog.current?.querySelectorAll("li");
    if (panels && !calm()) animate(panels, { translateY: [50, 0], opacity: [0, 1], delay: stagger(70), duration: 480, ease: "outExpo" });
  }, []);

  return (
    <dialog ref={dialog} className="swap" aria-labelledby="swap" onClose={onClose}>
      <h2 id="swap">Which one comes down?</h2>
      <p>{show.label} takes its place on Mt. Rushmore, and the one you pick goes to S.</p>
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
        <button
          type="button"
          className="go"
          disabled={!leaving}
          onClick={() => {
            onSwap(picked);
            dialog.current?.close();
          }}
        >
          {leaving ? `Take down ${leaving.label}` : "Take it down"}
        </button>
        <button type="button" onClick={() => dialog.current?.close()}>Leave it alone</button>
      </div>
    </dialog>
  );
}
