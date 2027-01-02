"use client";

import "./franchise-tag.css";
import { type MouseEvent, type PointerEvent, useEffect, useRef } from "react";

/** What the tag stands for. Everything in `Whole.ids` is an anime, so nothing here says manga. */
export const COVERS = "every season, movie and spinoff";

const NOTE = "franchise-note";
/** Passing over a tag on the way to something else doesn't open anything. */
const OPEN_MS = 200;
/** Time to get from the tag to the note without losing it. */
const CLOSE_MS = 150;
const EDGE = 12;
const GAP = 12;

/** The tag that's being explained. There's one note on the page, for all of them. */
let explained: Element | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

const noteOf = () => document.getElementById(NOTE);

/** Over the tag, or under it when there's no room. */
function put() {
  const note = noteOf();
  if (!note || !explained) return;
  const tag = explained.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const over = tag.top - GAP - note.offsetHeight;
  note.style.left = `${Math.max(EDGE, Math.min(tag.left, clientWidth - EDGE - note.offsetWidth))}px`;
  note.style.top = `${over >= EDGE ? over : Math.min(tag.bottom + GAP, clientHeight - EDGE - note.offsetHeight)}px`;
}

function open(tag: Element) {
  clearTimeout(timer);
  const note = noteOf();
  if (!note || !tag.isConnected) return;
  explained = tag;
  if (!note.matches(":popover-open")) note.showPopover();
  put();
}

function close(tag: Element | null = explained) {
  if (tag !== explained) return;
  clearTimeout(timer);
  explained = null;
  const note = noteOf();
  if (note?.matches(":popover-open")) note.hidePopover();
}

const openSoon = (tag: Element) => {
  clearTimeout(timer);
  timer = setTimeout(() => open(tag), OPEN_MS);
};
const closeSoon = () => {
  clearTimeout(timer);
  timer = setTimeout(() => close(), CLOSE_MS);
};

/** What every "Franchise" tag says about itself. In the top layer, so a cover's shape or a dialog never hides it. */
export function FranchiseNote() {
  useEffect(() => {
    addEventListener("scroll", put, { capture: true, passive: true });
    addEventListener("resize", put);
    // The cover it's on may still have been growing.
    addEventListener("transitionend", put);
    return () => {
      removeEventListener("scroll", put, { capture: true });
      removeEventListener("resize", put);
      removeEventListener("transitionend", put);
    };
  }, []);
  return (
    <div id={NOTE} role="tooltip" popover="auto" className="franchise-note" onPointerEnter={() => clearTimeout(timer)} onPointerLeave={closeSoon}>
      <p>This pick is the whole franchise: {COVERS}.</p>
    </div>
  );
}

interface Props {
  /** It's within a link or a button, or next to one that says the same. Then it can't be a button too, and that one explains it to the keyboard. */
  isPart?: boolean;
  isHidden?: boolean;
}

/** Marks a pick that stands for its whole franchise. Pointing at it, tapping it or reaching it with the keyboard says what that means. */
export function FranchiseTag({ isPart = false, isHidden = false }: Props) {
  const tag = useRef<HTMLElement>(null);
  const isTouch = useRef(false);

  useEffect(() => {
    const element = tag.current;
    if (!element) return;
    const host = element.closest("a, button");
    const onFocus = () => host?.matches(":focus-visible") && openSoon(element);
    const onBlur = () => {
      clearTimeout(timer);
      close(element);
    };
    host?.setAttribute("aria-describedby", NOTE);
    host?.addEventListener("focus", onFocus);
    host?.addEventListener("blur", onBlur);
    return () => {
      host?.removeAttribute("aria-describedby");
      host?.removeEventListener("focus", onFocus);
      host?.removeEventListener("blur", onBlur);
      clearTimeout(timer);
      close(element);
    };
  }, []);

  const on = {
    onPointerEnter: ({ pointerType, buttons, currentTarget }: PointerEvent) => pointerType !== "touch" && buttons === 0 && openSoon(currentTarget),
    onPointerLeave: ({ pointerType }: PointerEvent) => pointerType !== "touch" && closeSoon(),
    onPointerDown: ({ pointerType }: PointerEvent) => {
      clearTimeout(timer);
      isTouch.current = pointerType === "touch";
    },
    onClick: (event: MouseEvent) => {
      // A mouse has already seen the note, so a click on a cover's tag does what the cover does.
      if (isPart && !isTouch.current) return;
      event.preventDefault();
      event.stopPropagation();
      open(event.currentTarget);
    },
  };
  const inside = <>Franchise<span className="reach" /></>;
  return isPart
    ? <span ref={tag} className="franchise" aria-hidden={isHidden || undefined} {...on}>{inside}</span>
    : <button ref={tag as React.RefObject<HTMLButtonElement>} type="button" className="franchise" {...on}>{inside}</button>;
}
