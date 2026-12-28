import { useState } from "react";
import type { Show } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import type { useCollection } from "../collection";
import type { Undoable } from "../undo-bar";
import { FavoriteDialog } from "./favorite-dialog";

type Collection = Pick<ReturnType<typeof useCollection>, "shows" | "board" | "favorite" | "setFavorite">;

/** Picking, changing and taking away the all-time favorite. What happened goes to `say`, with a way back. */
export function useFavorite({ shows, board, favorite, setFavorite }: Collection, say: (what: Undoable) => void, isOnProfile = false) {
  const [asking, setAsking] = useState<{ show?: Show } | null>(null);
  return {
    favorite,
    /** Without a show, it searches for one. */
    ask: (show?: Show) => setAsking(show ? { show } : {}),
    remove() {
      if (favorite) say({ text: `${favorite.show.label} isn’t your all-time favorite anymore.`, undo: setFavorite(null) });
    },
    dialog: asking && (
      <FavoriteDialog
        shows={shows}
        board={board}
        show={asking.show}
        onSave={(next, { label }, anime) => {
          const isNew = next.name !== board.favorite?.name;
          const undo = setFavorite(next, anime);
          say({
            text: isNew ? `${label} is your all-time favorite.` : "Saved.",
            undo,
            ...(HAS_ACCOUNTS && !isOnProfile && { link: { href: "/me", text: "See your profile" } }),
          });
        }}
        onClose={() => setAsking(null)}
      />
    ),
  };
}

export type FavoritePick = ReturnType<typeof useFavorite>;

/** On the page of the show that's the favorite: that it is, and why. */
export function BestEver({ show, pick: { favorite } }: { show: Show; pick: FavoritePick }) {
  if (favorite?.show.name !== show.name) return null;
  return (
    <>
      <p className="best-ever">Your all-time favorite</p>
      {favorite.why && <p className="best-why">{favorite.why}</p>}
    </>
  );
}
