import { useMemo, useSyncExternalStore } from "react";
import type { Board } from "../lib/board";
import type { Anime } from "../lib/catalog";

/** Everything the site keeps for a person. */
export interface Saved {
  /** Their Mt. Rushmore and grades, or null until they change something. */
  board: Board | null;
  /** Anime they've seen that aren't on the starting list, oldest pick first. */
  seen: Anime[];
  /** Anime they want to watch, oldest pick first. */
  watch: Anime[];
}

/*
 * This file is the only place that knows where that is. For now it's this browser,
 * under one key for each part. Accounts can replace what's below, as long as
 * `useSaved` and `save` keep working the same.
 */
const KEYS = { board: "board", seen: "seen-anime", watch: "watch-list" } as const satisfies Record<keyof Saved, string>;
const PARTS = Object.keys(KEYS) as (keyof Saved)[];

const listeners = new Set<() => void>();
/** For browsers that refuse storage: it still works until the tab closes. */
const unsaved = new Map<string, string>();

/** All parts as one string, so React can tell when any of them changed. */
function read(): string {
  const parts = PARTS.map((part) => {
    const key = KEYS[part];
    try {
      return localStorage.getItem(key) ?? unsaved.get(key) ?? null;
    } catch {
      return unsaved.get(key) ?? null;
    }
  });
  return JSON.stringify(parts);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
};

const toList = (value: unknown): Anime[] => (Array.isArray(value) ? (value as Anime[]) : []);

/** What's saved, kept up to date. Empty while the page is being built. */
export function useSaved(): Saved {
  const text = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => {
    const [board, seen, watch] = (JSON.parse(text) as (string | null)[]).map(parse);
    return { board: (board ?? null) as Board | null, seen: toList(seen), watch: toList(watch) };
  }, [text]);
}

/** Saves the parts that changed, and updates every part of the page that shows them. */
export function save(change: Partial<Saved>) {
  for (const part of PARTS) {
    if (!(part in change)) continue;
    const text = JSON.stringify(change[part]);
    unsaved.set(KEYS[part], text);
    try {
      localStorage.setItem(KEYS[part], text);
    } catch {
      // `unsaved` has it.
    }
  }
  for (const listener of listeners) listener();
}
