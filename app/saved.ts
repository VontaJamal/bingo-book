import { useMemo, useSyncExternalStore } from "react";

const parse = (saved: string | null): unknown => {
  try {
    return JSON.parse(saved ?? "null");
  } catch {
    return null;
  }
};

/** Something kept in this browser under a key, and shared by every part of the page that uses it. */
export function savedAs(key: string) {
  const listeners = new Set<() => void>();
  /** For browsers that refuse storage: it still works until the tab closes. */
  let unsaved: string | null = null;

  const read = () => {
    try {
      return localStorage.getItem(key) ?? unsaved;
    } catch {
      return unsaved;
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      removeEventListener("storage", listener);
    };
  };

  return {
    /** The saved value, or null when nothing is, which includes while the page is being built. */
    useSaved(): unknown {
      const saved = useSyncExternalStore(subscribe, read, () => null);
      return useMemo(() => parse(saved), [saved]);
    },
    save(value: unknown) {
      unsaved = JSON.stringify(value);
      try {
        localStorage.setItem(key, unsaved);
      } catch {
        // `unsaved` has it.
      }
      for (const listener of listeners) listener();
    },
  };
}
