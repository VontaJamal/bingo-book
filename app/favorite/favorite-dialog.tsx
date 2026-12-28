import "./favorite.css";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Board, byRank, type Favorite, MOST_WHY, toWhy, type Whole } from "../../lib/board";
import { matches } from "../../lib/search";
import { favoriteOf, type Show } from "../../lib/shows";
import { Poster } from "../board/poster";
import { RushmoreDialog } from "../board/rushmore-dialog";

/** How close to the limit it starts to count down. */
const NEARLY = 40;

interface Props {
  shows: Show[];
  board: Board;
  /** The show it's about, when that's known. Without one, it asks. */
  show?: Show | undefined;
  onSave: (favorite: Favorite, show: Show) => void;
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
  const now = board.favorite;
  const isNow = picked?.name === now?.name;
  /** What it stands for. Undefined until that's been answered. */
  const [as, setAs] = useState<Whole | null | undefined>(show && isNow ? (now?.whole ?? null) : undefined);
  // The question closes itself once it's answered, and that isn't someone leaving.
  const isAnswered = useRef(false);

  if (!picked) return <WhichShow shows={shows} board={board} onPick={setPicked} onClose={onClose} />;

  // A show on Mt. Rushmore has answered this already, and a franchise from the list is always whole.
  const known = board.four.includes(picked.name) ? (board.whole?.[picked.name] ?? null) : picked.id === null ? null : as;
  if (known === undefined) {
    return (
      <RushmoreDialog
        show={picked}
        four={[]}
        onSwap={(_, whole) => {
          isAnswered.current = true;
          setAs(whole);
        }}
        onClose={() => isAnswered.current || onClose()}
      />
    );
  }

  const next: Favorite = { name: picked.name, ...(known && { whole: known }) };
  const about = favoriteOf(shows, { ...board, favorite: next })?.show ?? picked;
  return <Why show={about} why={isNow ? (now?.why ?? "") : ""} isNow={isNow} onSave={(why) => onSave({ ...next, ...(why && { why }) }, about)} onClose={onClose} />;
}

function WhichShow({ shows, board, onPick, onClose }: { shows: Show[]; board: Board; onPick: (show: Show) => void; onClose: () => void }) {
  const { dialog, close } = useOpen();
  const [typed, setTyped] = useState("");
  // Best first, then what has no grade yet.
  const rank = new Map(byRank(board).map((name, i) => [name, i]));
  const placeOf = ({ name }: Show) => rank.get(name) ?? rank.size;
  const found = shows.filter(({ label }) => !typed.trim() || matches(label, typed)).sort((a, b) => placeOf(a) - placeOf(b));
  return (
    <dialog ref={dialog} closedby="any" className="swap favorite-pick" aria-labelledby="which" onClose={onClose}>
      <h2 id="which">What’s your all-time favorite?</h2>
      <label>
        Find it in your shows
        <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" spellCheck={false} />
      </label>
      <ul className="covers">
        {found.map((show) => (
          <li key={show.name}>
            <button type="button" onClick={() => onPick(show)}>
              <span className="art"><Poster show={show} /></span>
              <span className="name">{show.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{found.length === 0 && "None of your shows go by that name."}</p>
      <p>Not here? <Link href="/discover?mark=seen">Add it to the shows you’ve seen</Link></p>
      <button type="button" className="quiet" onClick={close}>Leave it as it is</button>
    </dialog>
  );
}

function Why({ show, why, isNow, onSave, onClose }: { show: Show; why: string; isNow: boolean; onSave: (why: string) => void; onClose: () => void }) {
  const { dialog, close } = useOpen();
  const [typed, setTyped] = useState(why);
  const left = MOST_WHY - typed.length;
  const save = (event: FormEvent) => {
    event.preventDefault();
    onSave(toWhy(typed));
    close();
  };
  return (
    // A click outside doesn't close this one, or it would throw away what they typed.
    <dialog ref={dialog} closedby="closerequest" className="swap favorite-why" aria-labelledby="why" onClose={onClose}>
      <form onSubmit={save}>
        <span className="art"><Poster show={show} big /></span>
        <div>
          <h2 id="why">{show.label}</h2>
          {show.isFranchise && <p className="all-of-it">The whole franchise</p>}
          <label>
            Why is it the best anime ever?
            <textarea value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={MOST_WHY} rows={2} autoFocus aria-describedby="why-note" />
          </label>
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
