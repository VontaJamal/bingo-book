import { calm } from "../board/calm";

/**
 * Jumps to a part of the page as if the screen was cut open in front of it. The motion
 * is in landing.css. The page is already there and working while the cut plays on top.
 */
export function cutTo(id: string): boolean {
  const part = document.getElementById(id);
  if (!part) return false;
  const land = () => {
    part.scrollIntoView({ block: "start", behavior: "instant" });
    part.focus({ preventScroll: true });
  };
  if (calm() || !document.startViewTransition) {
    land();
    return true;
  }

  const page = document.documentElement;
  page.toggleAttribute("data-cut", true);
  const cut = document.startViewTransition(() => {
    // Only the old screen becomes a picture, so clicks reach the new one. See page-change.tsx.
    page.toggleAttribute("data-live", true);
    land();
  });
  cut.ready.catch(() => {}).finally(() => page.removeAttribute("data-live"));
  cut.finished.catch(() => {}).finally(() => page.removeAttribute("data-cut"));
  return true;
}
