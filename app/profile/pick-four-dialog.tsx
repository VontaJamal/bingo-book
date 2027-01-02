import "./pick-four-dialog.css";
import { useEffect, useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import { Poster } from "../board/poster";
import type { useCollection } from "../collection";
import { Cross } from "../landing/cross";
import { Rack, tilesOf, TO_GO, useWall } from "./wall";

interface Props {
  collection: ReturnType<typeof useCollection>;
  onClose: () => void;
}

/**
 * A wall of covers under the four spots. A tap puts a show up, and another one takes it down. The covers never move
 * while someone picks. Each pick is saved right away, for its whole franchise.
 */
export function PickFourDialog({ collection, onClose }: Props) {
  const { shows, board, find, isHidden, putUp, place } = collection;
  const dialog = useRef<HTMLDialogElement>(null);
  /** Theirs, the way they were when this opened, so nothing jumps to the front once it's picked. */
  const [theirs] = useState(() => tilesOf(collection));
  const { spots, typed, setTyped, said, four, isFull, takeDown, wall } = useWall({ shows, board, place, putUp: ({ show, anime }) => putUp(show.name, anime) });
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} closedby="closerequest" className="wall" aria-labelledby="wall" onClose={onClose}>
      <header>
        <div>
          {/* The focus starts here, because in the search it would bring up a phone's keyboard. */}
          <h2 id="wall" tabIndex={-1} autoFocus>{isFull ? "Your Mt. Rushmore" : "Pick your four"}</h2>
          <p>{TO_GO[board.four.length]}</p>
        </div>
        <button type="button" className="go" data-ready={isFull || undefined} onClick={() => dialog.current?.close()}>Done</button>
      </header>
      <ol ref={spots} aria-label="Mt. Rushmore">
        {Array.from({ length: SPOTS }, (_, i) => {
          const show = four[i];
          return show ? (
            <li key={show.name} data-name={show.name}>
              <button type="button" onClick={() => takeDown(show)} aria-label={`Take ${show.label} off`}>
                <span className="art"><Poster show={show} big /></span>
                <span className="cross" aria-hidden="true"><Cross /></span>
              </button>
            </li>
          ) : <li key={i} aria-hidden="true"><span className="art"><span className="empty">{i + 1}</span></span></li>;
        })}
      </ol>
      <label>
        <span className="sr-only">Search for an anime</span>
        <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Or search any anime" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
      </label>
      <p className="sr-only" role="status">{said}</p>
      <Rack typed={typed} theirs={theirs} find={find} isHidden={isHidden} {...wall} />
    </dialog>
  );
}
