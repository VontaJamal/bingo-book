import { useState } from "react";
import type { Show } from "../../lib/shows";
import type { useCollection } from "../collection";
import type { Undoable } from "../undo-bar";

/** Taking a show off from its own page, with a way back in the bar at the bottom. */
export function useTakeOff({ board, place, takeOut, undo }: Pick<ReturnType<typeof useCollection>, "board" | "place" | "takeOut" | "undo">) {
  const [last, setLast] = useState<Undoable | null>(null);
  return {
    say: setLast,
    bar: { last, onDone: () => setLast(null) },
    takeOut: ({ name, label }: Show) => setLast({ text: `${label} is out of your rankings.`, undo: takeOut(name) }),
    takeDown({ name, label }: Show) {
      place(name, { grade: "S" });
      setLast({ text: `${label} is off Mt. Rushmore and in S now.`, undo: () => undo(board) });
    },
  };
}
