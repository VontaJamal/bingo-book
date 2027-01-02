"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { calm } from "../board/calm";
import type { Side } from "../../lib/shelf";
import { Glass } from "./glass";

const load = () => import("./search-dialog");
const SearchDialog = lazy(async () => ({ default: (await load()).SearchDialog }));

/**
 * Opens the search from anywhere: this button in the menu, "/", or Ctrl+K and Command+K.
 * On a page with a search box of its own, the button is gone and the keys go to that box.
 */
export function SearchButton({ side }: { side: Side }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  /** The search brings the whole list with it, so it loads the first time it's needed. */
  const [isWanted, setIsWanted] = useState(false);

  const open = () => {
    // The manga side has its search on a page.
    if (side === "manga") return router.push("/manga/discover?find");
    setIsWanted(true);
    setIsOpen(true);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isSlash = event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;
      const isK = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
      const isTyping = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
      if ((!isSlash && !isK) || (isSlash && isTyping) || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      const box = document.querySelector<HTMLInputElement>("[data-page-search]");
      if (!box) return open();
      box.focus({ preventScroll: true });
      box.select();
      box.scrollIntoView({ block: "center", behavior: calm() ? "instant" : "smooth" });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [side]);

  return (
    <>
      <button type="button" className="find" aria-label={`Search ${side}`} aria-keyshortcuts="/ Control+K Meta+K" onClick={open} onPointerEnter={() => side === "anime" && void load()} onFocus={() => side === "anime" && void load()}>
        <Glass />
        <span>Search<b> {side}</b></span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      {isWanted && <Suspense fallback={null}><SearchDialog isOpen={isOpen} onClose={() => setIsOpen(false)} /></Suspense>}
    </>
  );
}
