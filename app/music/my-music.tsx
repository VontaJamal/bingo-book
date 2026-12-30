import { type FormEvent, useRef, useState } from "react";
import { type Music, readMusic, toLookUp, whyNot } from "../../lib/music";
import { useBusy } from "../click-feedback";
import type { useCollection } from "../collection";
import type { Undoable } from "../undo-bar";

type Collection = Pick<ReturnType<typeof useCollection>, "board" | "setMusic">;

/** Asks the server where a short link leads. Bandcamp also needs that for its player, and without an answer it's a link to the page. */
async function find(pasted: string): Promise<Music | null> {
  const here = readMusic(pasted);
  if (!toLookUp(pasted) || here?.player) return here;
  try {
    const response = await fetch("/api/music", { method: "POST", body: pasted });
    const { url } = (response.ok ? await response.json() : {}) as { url?: string | null };
    return (url && readMusic(url)) || here;
  } catch {
    return here;
  }
}

/** Which song or playlist is on someone's profile, and the box to paste another into. */
export function MyMusic({ collection: { board, setMusic }, say, isFirst = false }: { collection: Collection; say: (what: Undoable) => void; /** They came for this, so the box is ready to type in. */ isFirst?: boolean }) {
  const { music } = board;
  const [isChanging, setIsChanging] = useState(false);
  const [problem, setProblem] = useState("");
  const [isLooking, setIsLooking] = useState(false);
  useBusy(isLooking);
  const input = useRef<HTMLInputElement>(null);

  const close = () => {
    setIsChanging(false);
    setProblem("");
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLooking) return;
    const pasted = input.current?.value ?? "";
    setIsLooking(true);
    const found = await find(pasted);
    setIsLooking(false);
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
        <p><a href={music} target="_blank" rel="noreferrer">{readMusic(music)?.from ?? "Your music"}</a> is on your profile.</p>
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
        <input ref={input} type="url" inputMode="url" placeholder="Spotify, YouTube, SoundCloud…" autoComplete="off" autoFocus={isChanging || isFirst} aria-invalid={!!problem} aria-describedby="music-problem" onChange={() => setProblem("")} />
      </label>
      <button type="submit" aria-disabled={isLooking}>{isLooking ? "Saving…" : "Save"}</button>
      {isChanging && <button type="button" className="quiet" onClick={close}>Cancel</button>}
      <p id="music-problem" role="alert">{problem}</p>
    </form>
  );
}
