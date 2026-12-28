import { useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { type Show, toShow } from "../../lib/shows";
import { RushmoreDialog } from "../board/rushmore-dialog";
import type { useCollection } from "../collection";
import { Finder } from "../search/find-here";
import type { Undoable } from "../undo-bar";

/** Fills Mt. Rushmore from a search, one show at a time, with the same question about the franchise as everywhere else. */
export function usePickFour({ shows, board, putUp }: ReturnType<typeof useCollection>, say: (what: Undoable) => void) {
  const [isSearching, setIsSearching] = useState(false);
  const [found, setFound] = useState<{ show: Show; anime: Anime | null } | null>(null);
  /** The search closes itself once something is picked, and that isn't someone leaving. */
  const close = () => setIsSearching(false);

  const pick = (show: Show, anime: Anime | null) => {
    if (board.four.includes(show.name)) say({ text: `${show.label} is on your Mt. Rushmore already.` });
    else setFound({ show, anime });
  };
  /** Dialogs can say they're done twice, and a show only goes up once. */
  const isUp = useRef(false);

  return {
    ask: () => {
      isUp.current = false;
      setIsSearching(true);
    },
    dialog: (
      <>
        {isSearching && (
          <Finder title="Your Mt. Rushmore" onPick={(anime) => pick(toShow(anime), anime)} onShow={(show) => pick(show, null)} onClose={close} />
        )}
        {found && (
          <RushmoreDialog
            show={found.show}
            four={board.four.flatMap((name) => shows.find((show) => show.name === name) ?? [])}
            onSwap={(_, as) => {
              if (isUp.current) return;
              isUp.current = true;
              const undo = putUp(found.show.name, as, found.anime);
              const left = SPOTS - board.four.length - 1;
              say({ text: `${as?.label ?? found.show.label} is on your Mt. Rushmore. ${left === 0 ? "That’s all four." : `${left} to go.`}`, undo });
            }}
            onClose={() => setFound(null)}
          />
        )}
      </>
    ),
  };
}
