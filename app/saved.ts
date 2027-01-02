import { useMemo, useSyncExternalStore } from "react";
import type { Board } from "../lib/board";
import type { Anime } from "../lib/catalog";
import type { Saved } from "../lib/saved-data";
import type { Shelf } from "../lib/shelf";

/*
 * What someone saves is always in this browser, under one key for each part, so
 * pages open right away and work offline. For people with an account,
 * app/account.ts keeps that copy and the one on the server the same.
 */
const KEYS = { board: "board", seen: "seen-anime", watch: "watch-list", hidden: "hidden-anime", manga: "manga" } as const satisfies Record<keyof Saved, string>;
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

/** Calls back after every change, also from another tab. What it returns stops that. */
export function subscribe(listener: () => void) {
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

function toSaved(text: string): Saved {
  const [board, seen, watch, hidden, manga] = (JSON.parse(text) as (string | null)[]).map(parse);
  return { board: (board ?? null) as Board | null, seen: toList(seen), watch: toList(watch), hidden: toList(hidden), manga: (manga ?? null) as Shelf | null };
}

/** What's saved, kept up to date. Empty while the page is being built. */
export function useSaved(): Saved {
  const text = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => toSaved(text), [text]);
}

/** What's saved right now. */
export const readSaved = (): Saved => toSaved(read());

let onSave = () => {};
/** Calls back after every `save`, but not after `write`. */
export const whenSaved = (callback: () => void) => { onSave = callback; };

/** Saves the parts that changed, and updates every part of the page that shows them. */
export function save(change: Partial<Saved>) {
  write(change);
  onSave();
}

/** Changes this browser's copy only. */
export function write(change: Partial<Saved>) {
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
