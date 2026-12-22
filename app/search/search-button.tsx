"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { Glass } from "./glass";

const load = () => import("./search-dialog");
const SearchDialog = lazy(async () => ({ default: (await load()).SearchDialog }));

/** Opens the search from anywhere: this button in the menu, "/", or Ctrl+K and Command+K. */
export function SearchButton() {
  const [isOpen, setIsOpen] = useState(false);
  /** The search brings the whole list with it, so it loads the first time it's needed. */
  const [isWanted, setIsWanted] = useState(false);

  const open = () => {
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
      open();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button type="button" className="find" aria-label="Search anime" aria-keyshortcuts="/ Control+K Meta+K" onClick={open} onPointerEnter={() => void load()} onFocus={() => void load()}>
        <Glass />
        <span>Search anime</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      {isWanted && <Suspense fallback={null}><SearchDialog isOpen={isOpen} onClose={() => setIsOpen(false)} /></Suspense>}
    </>
  );
}
