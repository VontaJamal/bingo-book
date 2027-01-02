import "./favorite.css";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Board, type Favorite, MOST_WHY, toWhy, type Whole } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { favoriteOf, type Show, toShow } from "../../lib/shows";
import { findWhole } from "../board/find-franchise";
import { Poster } from "../board/poster";
import { FranchiseTag } from "../franchise-tag";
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
 * Picking the one all-time favorite: which show, and why. It counts as its whole franchise, and "Edit profile"
 * can change that. Nothing changes until it's saved, and the why can stay empty.
 */
export function FavoriteDialog({ shows, board, show, onSave, onClose }: Props) {
  const [picked, setPicked] = useState<{ show: Show; anime: Anime | null } | null>(show ? { show, anime: null } : null);
  const isFound = useRef(false);

  if (!picked) {
    const pick = (show: Show, anime: Anime | null) => {
      isFound.current = true;
      setPicked({ show, anime });
    };
    return <Finder title="Your all-time favorite" onPick={(anime) => pick(toShow(anime), anime)} onShow={(show) => pick(show, null)} onClose={() => isFound.current || onClose()} />;
  }
  return <Why {...picked} shows={shows} board={board} onSave={onSave} onClose={onClose} />;
}

/** What a show stands for as the favorite when that's settled already, and undefined when it isn't. */
function settledFor({ name, id }: Show, { favorite, four, whole }: Board): Whole | null | undefined {
  if (four.includes(name)) return whole?.[name] ?? null;
  if (favorite?.name === name) return favorite.whole ?? null;
  // A franchise from the list is always whole.
  return id === null ? null : undefined;
}

function Why({ show: picked, anime, shows, board, onSave, onClose }: Props & { show: Show; anime: Anime | null }) {
  const { dialog, close } = useOpen();
  const isNow = picked.name === board.favorite?.name;
  const [typed, setTyped] = useState((isNow && board.favorite?.why) || "");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [as, setAs] = useState(() => settledFor(picked, board));
  /** Its franchise, looked up while they think about why. */
  const looking = useRef<Promise<Whole | null> | null>(null);
  useEffect(() => {
    if (as === undefined) (looking.current ??= findWhole(picked)).then(setAs, () => setAs(null));
  }, []);
  const toFavorite = (whole: Whole | null | undefined): Favorite => ({ name: picked.name, ...(whole && { whole }) });
  const aboutIt = (favorite: Favorite) => favoriteOf([...shows, picked], { ...board, favorite })?.show ?? picked;
  const show = aboutIt(toFavorite(as));
  const area = useRef<HTMLTextAreaElement>(null);
  const left = MOST_WHY - typed.length;
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    const why = toWhy(typed);
    const found = problemIn(why);
    setProblem(found);
    if (found) {
      area.current?.focus();
      return;
    }
    setIsSaving(true);
    const next = toFavorite(as === undefined ? await looking.current?.catch(() => null) : as);
    // They may have closed it while it was still looking.
    if (!dialog.current?.open) return;
    onSave({ ...next, ...(why && { why }) }, aboutIt(next), anime);
    close();
  };
  return (
    // A click outside doesn't close this one, or it would throw away what they typed.
    <dialog ref={dialog} closedby="closerequest" className="swap favorite-why" aria-labelledby="why" onClose={onClose}>
      <form onSubmit={save}>
        <span className="art"><Poster show={show} big /></span>
        <div>
          <h2 id="why">{show.label}</h2>
          {show.isFranchise && <p><FranchiseTag /></p>}
          <label>
            Why is it the best anime ever?
            <textarea ref={area} value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={MOST_WHY} rows={2} autoFocus aria-invalid={!!problem} aria-describedby={problem ? "why-problem why-note" : "why-note"} />
          </label>
          {problem && <p id="why-problem" role="alert">{ADVICE[problem]}</p>}
          <p id="why-note">{left <= NEARLY ? `${left} left` : "One line is plenty, and you can skip it."}</p>
          <div className="actions">
            <button type="submit" className="go" aria-disabled={isSaving}>{isSaving ? "Saving…" : isNow ? "Save" : "Make it my favorite"}</button>
            <button type="button" onClick={close}>Cancel</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
