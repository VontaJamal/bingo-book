import { useSyncExternalStore } from "react";

/** lib/first-look.ts reads this before the page is drawn, and notes it on <html>. */
const KEY = "village-folded";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

function setFolded(isFolded: boolean) {
  document.documentElement.toggleAttribute("data-folded", isFolded);
  try {
    if (isFolded) localStorage.setItem(KEY, "true");
    else localStorage.removeItem(KEY);
  } catch {
    // It stays that way until the page is loaded again.
  }
  for (const listener of listeners) listener();
}

/** For a link that leads to someone in the list. */
export const unfold = () => setFolded(false);

/** Whether someone keeps Your Village folded on their own page, in this browser. profile.css hides the list, so nothing moves once the page is up. */
export function useFold() {
  const isFolded = useSyncExternalStore(subscribe, () => "folded" in document.documentElement.dataset, () => false);
  return { isFolded, toggle: () => setFolded(!isFolded) };
}
