import "./favorite.css";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Board, type Favorite, MOST_WHY, toWhy, type Whole } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { favoriteOf, type Show, toShow } from "../../lib/shows";
import { Poster } from "../board/poster";
import { RushmoreDialog } from "../board/rushmore-dialog";
import { ADVICE, type Problem, problemIn } from "../../lib/words";
import { Finder } from "../search/find-here";

/** How close to the limit it starts to count down. */
const NEARLY = 40;

interface Props {
  shows: Show[];
  board: Board;
  /** The show it's about, when that's known. Without one, it starts with a search for any anime. */
  show?: Show | undefined;
  /** `anime` is for a show that isn't on their list yet. */
  onSave: (favorite: Favorite, show: Show, anime: Anime | null) => void;
  onClose: () => void;
}

/** Opens as soon as it's on the page. */
function useOpen() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return { dialog, close: () => dialog.current?.close() };
}

/**
 * Picking the one all-time favorite, one question at a time: which show, the whole franchise
 * or just this one, and why. Nothing changes until the last one is saved, and the why can stay empty.
 */
export function FavoriteDialog({ shows, board, show, onSave, onClose }: Props) {
  const [picked, setPicked] = useState(show);
  const [anime, setAnime] = useState<Anime | null>(null);
  const now = board.favorite;
  const isNow = picked?.name === now?.name;
  /** What it stands for. Undefined until that's been answered. */
  const [as, setAs] = useState<Whole | null | undefined>(show && isNow ? (now?.whole ?? null) : undefined);
  // The question closes itself once it's answered, and that isn't someone leaving.
  const isAnswered = useRef(false);
  const isFound = useRef(false);

  if (!picked) {
    const pick = (show: Show, anime: Anime | null) => {
      isFound.current = true;
      setPicked(show);
      setAnime(anime);
      if (show.name === now?.name) setAs(now.whole ?? null);
    };
    return <Finder title="Your all-time favorite" onPick={(anime) => pick(toShow(anime), anime)} onShow={(show) => pick(show, null)} onClose={() => isFound.current || onClose()} />;
  }

  // A show on Mt. Rushmore has answered this already, and a franchise from the list is always whole.
  const known = board.four.includes(picked.name) ? (board.whole?.[picked.name] ?? null) : picked.id === null ? null : as;
  if (known === undefined) {
    return (
      <RushmoreDialog
        show={picked}
        four={[]}
        asks
        onSwap={(_, whole) => {
          isAnswered.current = true;
          setAs(whole);
        }}
        onClose={() => isAnswered.current || onClose()}
      />
    );
  }

  const next: Favorite = { name: picked.name, ...(known && { whole: known }) };
  const about = favoriteOf([...shows, picked], { ...board, favorite: next })?.show ?? picked;
  return <Why show={about} why={isNow ? (now?.why ?? "") : ""} isNow={isNow} onSave={(why) => onSave({ ...next, ...(why && { why }) }, about, anime)} onClose={onClose} />;
}

function Why({ show, why, isNow, onSave, onClose }: { show: Show; why: string; isNow: boolean; onSave: (why: string) => void; onClose: () => void }) {
  const { dialog, close } = useOpen();
  const [typed, setTyped] = useState(why);
  const [problem, setProblem] = useState<Problem | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const left = MOST_WHY - typed.length;
  const save = (event: FormEvent) => {
    event.preventDefault();
    const why = toWhy(typed);
    const found = problemIn(why);
    setProblem(found);
    if (found) {
      area.current?.focus();
      return;
    }
    onSave(why);
    close();
  };
  return (
    // A click outside doesn't close this one, or it would throw away what they typed.
    <dialog ref={dialog} closedby="closerequest" className="swap favorite-why" aria-labelledby="why" onClose={onClose}>
      <form onSubmit={save}>
        <span className="art"><Poster show={show} big /></span>
        <div>
          <h2 id="why">{show.label}</h2>
          {show.isFranchise && <p><span className="franchise">Franchise</span></p>}
          <label>
            Why is it the best anime ever?
            <textarea ref={area} value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={MOST_WHY} rows={2} autoFocus aria-invalid={!!problem} aria-describedby={problem ? "why-problem why-note" : "why-note"} />
          </label>
          {problem && <p id="why-problem" role="alert">{ADVICE[problem]}</p>}
          <p id="why-note">{left <= NEARLY ? `${left} left` : "One line is plenty, and you can skip it."}</p>
          <div className="actions">
            <button type="submit" className="go">{isNow ? "Save" : "Make it my favorite"}</button>
            <button type="button" onClick={close}>Cancel</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
