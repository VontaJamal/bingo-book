import { useMemo, useSyncExternalStore } from "react";
import { type Board, type Drop, move, restore } from "../../lib/board";

const KEY = "board";
const listeners = new Set<() => void>();
/** For browsers that refuse storage: the board still works until the tab closes. */
let unsaved: string | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
}

function write(board: Board) {
  unsaved = JSON.stringify(board);
  try {
    localStorage.setItem(KEY, unsaved);
  } catch {
    // `unsaved` has it.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

function parse(saved: string | null): unknown {
  try {
    return JSON.parse(saved ?? "null");
  } catch {
    return null;
  }
}

/** The board, kept in the browser until there are accounts, and shared by every page. */
export function useBoard(start: Board) {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const board = useMemo(() => restore(start, parse(saved)), [start, saved]);
  return { board, place: (name: string, to: Drop) => write(move(board, name, to)) };
}
