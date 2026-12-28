import { type FormEvent, useRef, useState } from "react";
import { readMusic, whyNot } from "../../lib/music";
import type { useCollection } from "../collection";
import type { Undoable } from "../undo-bar";
import { Player } from "./player";

type Collection = Pick<ReturnType<typeof useCollection>, "board" | "setMusic">;

/** The song or playlist on someone's own profile, and the box to paste one into. */
export function MyMusic({ collection: { board, setMusic }, say }: { collection: Collection; say: (what: Undoable) => void }) {
  const { music } = board;
  const [isChanging, setIsChanging] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const close = () => {
    setIsChanging(false);
    setProblem("");
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const pasted = input.current?.value ?? "";
    const found = readMusic(pasted);
    if (!found) {
      setProblem(whyNot(pasted));
      input.current?.focus();
      return;
    }
    if (found.url !== music) say({ text: "Your music is on your profile.", undo: setMusic(found.url) });
    close();
  };

  if (music && !isChanging) {
    return (
      <>
        <Player url={music} />
        <div className="music-actions">
          <button type="button" className="quiet" onClick={() => setIsChanging(true)}>Change it</button>
          <button type="button" className="quiet" onClick={() => say({ text: "Your music is off your profile.", undo: setMusic(null) })}>Take it off</button>
        </div>
      </>
    );
  }
  return (
    <form className="naming" onSubmit={save} noValidate>
      <label>
        Paste a link to a song, album or playlist
        <input ref={input} type="url" inputMode="url" placeholder="Spotify or Apple Music" autoComplete="off" autoFocus={isChanging} aria-invalid={!!problem} aria-describedby="music-problem" onChange={() => setProblem("")} />
      </label>
      <button type="submit">Save</button>
      {isChanging && <button type="button" className="quiet" onClick={close}>Cancel</button>}
      <p id="music-problem" role="alert">{problem}</p>
    </form>
  );
}
