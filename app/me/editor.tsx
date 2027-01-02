import "./editor.css";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import type { Show } from "../../lib/shows";
import { AccentPicker } from "../accent";
import type { Ever } from "../board/ever";
import { Poster } from "../board/poster";
import { RushmoreDialog } from "../board/rushmore-dialog";
import type { useCollection } from "../collection";
import type { FavoritePick } from "../favorite/use-favorite";
import { MyMusic } from "../music/my-music";
import { FindHere } from "../search/find-here";
import type { Undoable } from "../undo-bar";

interface Props {
  collection: ReturnType<typeof useCollection>;
  favorite: Pick<FavoritePick, "favorite" | "ask" | "remove">;
  /** Fills a free spot on Mt. Rushmore. */
  onPick: () => void;
  say: (what: Undoable) => void;
  /** They came to add music, so it opens there. */
  isForMusic: boolean;
  /** Their profile shows anime. Someone only into manga changes their four on the rankings. */
  hasAnime: boolean;
  /** For someone into both. */
  ever?: Ever;
  onClose: () => void;
  /** Says what just changed. */
  children: ReactNode;
}

/** Everything about how someone's profile looks, in one place. Each change is saved right away. */
export function ProfileEditor({ collection, favorite: { favorite, ask, remove }, onPick, say, isForMusic, hasAnime, ever, onClose, children }: Props) {
  const { board, shows, stand, setFavorite, undo } = collection;
  const dialog = useRef<HTMLDialogElement>(null);
  const [changing, setChanging] = useState<Show | null>(null);
  const four = board.four.flatMap((name) => shows.find((show) => show.name === name) ?? []);
  const left = SPOTS - board.four.length;
  /** For the favorite, what it stands for on Mt. Rushmore counts when it's up there. */
  const isUp = ({ name }: Show) => board.four.includes(name);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <>
      <dialog ref={dialog} closedby="any" className="swap editor" aria-labelledby="editor" onClose={onClose}>
        <h2 id="editor">Edit profile</h2>

        {hasAnime && <section aria-labelledby="edit-four">
          <h3 id="edit-four">Mt. Rushmore</h3>
          {four.length > 0 && <p>Tap one to change its cover.</p>}
          {four.length > 0 && (
            <ul>
              {four.map((show) => (
                <li key={show.name}>
                  <button type="button" aria-label={`Change ${show.label}`} onClick={() => setChanging(show)}>
                    <span className="art"><Poster show={show} big /></span>
                    <span className="name">{show.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {left > 0 && <FindHere label={left === SPOTS ? "Pick your four" : `Pick ${left} more`} onClick={onPick} />}
        </section>}

        {hasAnime && <section aria-labelledby="edit-favorite">
          <h3 id="edit-favorite">All-time favorite</h3>
          {favorite && <p>{favorite.show.label}</p>}
          <div className="links">
            {favorite && <button type="button" className="quiet" onClick={() => setChanging(favorite.show)}>Change the cover</button>}
            {favorite && <button type="button" className="quiet" onClick={() => ask(favorite.show)}>{favorite.why ? "Change why" : "Say why it’s the best"}</button>}
            <button type="button" className="quiet" onClick={() => ask()}>{favorite ? "Pick another" : "Pick one"}</button>
            {favorite && <button type="button" className="quiet" onClick={remove}>Take it off</button>}
          </div>
        </section>}

        {ever && <section aria-labelledby="edit-ever">
          <h3 id="edit-ever">Four favorites ever</h3>
          <p>{ever.shows.length > 0 ? ever.shows.map(({ label }) => label).join(", ") : "Only if you want them: your anime and manga together."}</p>
          <div className="links"><button type="button" className="quiet" onClick={ever.ask}>{ever.shows.length > 0 ? "Change them" : "Add them"}</button></div>
        </section>}

        <section aria-labelledby="edit-music">
          <h3 id="edit-music">Music</h3>
          <MyMusic collection={collection} say={say} isFirst={isForMusic} />
        </section>

        <section aria-labelledby="edit-color">
          <h3 id="edit-color">Theme color</h3>
          <AccentPicker />
        </section>

        <div className="actions"><button type="button" className="go" onClick={() => dialog.current?.close()}>Done</button></div>
        {children}
      </dialog>
      {/* Next to the editor and not in it, because React would tell the editor that it closed too. */}
      {changing && (
        <RushmoreDialog
          show={changing}
          four={[]}
          whole={isUp(changing) ? board.whole?.[changing.name] : board.favorite?.whole}
          onStand={(as) => {
            const before = board.favorite;
            if (isUp(changing)) stand(changing.name, as);
            else if (before) setFavorite({ name: before.name, ...(as && { whole: as }), ...(before.why && { why: before.why }) });
            say({ text: `${as?.label ?? changing.label} is changed.`, undo: () => undo(board) });
          }}
          onClose={() => setChanging(null)}
        />
      )}
    </>
  );
}
