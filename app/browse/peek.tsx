import "./peek.css";
import { type FocusEvent, type PointerEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { calm } from "../board/calm";
import { blurbOf, loadBlurb } from "./blurbs";

/** Passing over a cover on the way to another one doesn't open anything. */
const OPEN_MS = 250;
/** Going from one cover to the next, the next card comes sooner than the first. */
const WARM_MS = 400;
const NEXT_MS = 120;
/** How far the card reaches over the edge of its cover, so the two are one thing. The + stays in sight. */
const OVERLAP = 10;
/** How far a cover rises under the pointer, as in globals.css. The card goes along. */
const RISE = 12;
const EDGE = 12;
/** Room for the point at the side of the card, away from its corners. */
const POINT = 36;
const GENRES = 5;

/** Closes the card that's open. There's only ever one. */
let closeOpen: (() => void) | null = null;
let closedAt = -WARM_MS;

const between = (least: number, value: number, most: number) => Math.max(least, Math.min(value, most));

/**
 * On the top or the bottom edge of the cover, so the ones next to it stay in reach. On its side when the window is
 * too low for that. The point always lands on the cover, also when the card had to move over to fit.
 */
function put(card: HTMLElement, link: Element) {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const cover = (link.querySelector(".cover-box") ?? link).getBoundingClientRect();
  const { offsetWidth, offsetHeight } = card;
  const edge = cover.top - (link.closest("[data-lively]") && !calm() ? RISE : 0) + OVERLAP;
  const isAbove = edge - offsetHeight >= EDGE;
  const isBelow = !isAbove && cover.bottom - OVERLAP + offsetHeight <= height - EDGE;
  const isRight = cover.right - OVERLAP + offsetWidth <= width - EDGE;
  const side = isAbove ? "top" : isBelow ? "bottom" : isRight ? "right" : "left";

  const wanted = { top: cover.left, bottom: cover.left, right: cover.right - OVERLAP, left: cover.left + OVERLAP - offsetWidth }[side];
  const left = between(EDGE, wanted, width - EDGE - offsetWidth);
  const top = isBelow ? cover.bottom - OVERLAP : between(EDGE, cover.top, height - EDGE - offsetHeight);
  card.dataset.side = side;
  card.style.left = `${left}px`;
  // Held at the cover's edge, so it stays on it when the text turns out shorter.
  card.style.top = isAbove ? "auto" : `${top}px`;
  card.style.bottom = isAbove ? `${height - edge}px` : "auto";
  const point = isAbove || isBelow
    ? between(POINT, cover.left + cover.width * 0.35 - left, offsetWidth - POINT)
    : between(POINT, cover.top + cover.height * 0.35 - top, offsetHeight - POINT);
  card.style.setProperty("--point", `${point}px`);
}

/** The shows after this one on the page. */
function idsAfter(link: Element): number[] {
  const links = [...document.querySelectorAll<HTMLElement>("[data-peek]")];
  return links.slice(links.indexOf(link as HTMLElement) + 1).map(({ dataset }) => Number(dataset.peek));
}

interface CardProps {
  id: string;
  anime: Anime;
  /** What it stands for, instead of a year and a format. */
  as: string | null;
  link: Element;
  onClose: () => void;
}

function Card({ id, anime, as, link, onClose }: CardProps) {
  const card = useRef<HTMLDivElement>(null);
  const [blurb, setBlurb] = useState(() => blurbOf(anime.id));
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isGone = false;
    loadBlurb(anime.id, idsAfter(link)).then(() => isGone || setBlurb(blurbOf(anime.id)), () => isGone || setHasFailed(true));
    return () => void (isGone = true);
  }, [anime.id, link]);

  useLayoutEffect(() => {
    const element = card.current;
    if (!element) return;
    element.showPopover?.();
    put(element, link);
    const onScroll = () => {
      const { top, bottom, left, right } = link.getBoundingClientRect();
      if (bottom < 0 || top > innerHeight || right < 0 || left > innerWidth) onClose();
      else put(element, link);
    };
    const onKey = ({ key }: KeyboardEvent) => key === "Escape" && onClose();
    addEventListener("scroll", onScroll, { capture: true, passive: true });
    addEventListener("resize", onClose);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("scroll", onScroll, { capture: true });
      removeEventListener("resize", onClose);
      removeEventListener("keydown", onKey);
    };
    // `onClose` is new on every render, and does the same each time.
  }, [link]);

  // A long name, more genres or a long text make it taller, and then it may not fit where it was.
  useLayoutEffect(() => {
    if (card.current) put(card.current, link);
  }, [link, blurb, hasFailed]);

  const isLoading = blurb === undefined && !hasFailed;
  const facts = as ? [as] : [anime.year ?? blurb?.year, blurb?.format].filter(Boolean);
  const genres = blurb?.genres.slice(0, GENRES) ?? [];
  return (
    // The pointer goes through it, to whatever is under it.
    <div ref={card} id={id} role="tooltip" popover="manual" className="peek-about">
      <div>
        <p className="name">{anime.title}</p>
        <p className="facts">{facts.join("  ·  ")}</p>
        {isLoading ? <p className="genres"><span className="blank" /></p> : genres.length > 0 && <p className="genres">{genres.join(", ")}</p>}
        {isLoading
          ? <p className="text" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <span key={i} className="blank" />)}</p>
          : <p className="text">{hasFailed ? "The description didn’t load." : (blurb?.text ?? "No description yet.")}</p>}
      </div>
    </div>
  );
}

/** Pointing at a cover, or reaching it with the keyboard, shows its whole name and what it's about, until the pointer leaves. A finger opens the page. */
export function usePeek(anime: Anime, isOn: boolean, as: string | null = null) {
  const id = useId();
  const [link, setLink] = useState<Element | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const close = () => {
    clearTimeout(timer.current);
    if (closeOpen !== closeThis.current) return;
    closeOpen = null;
    closedAt = performance.now();
    setLink(null);
  };
  /** The same function for as long as the tile is there, to tell whose card is open. */
  const closeThis = useRef(close);

  const open = (element: Element) => {
    clearTimeout(timer.current);
    if (closeOpen === closeThis.current) return;
    const isWarm = closeOpen !== null || performance.now() - closedAt < WARM_MS;
    timer.current = setTimeout(() => {
      // Someone is choosing where they are with it, and that's in the same place.
      if (element.parentElement?.querySelector(".stands[data-open]")) return;
      closeOpen?.();
      closeOpen = closeThis.current;
      setLink(element);
    }, isWarm ? NEXT_MS : OPEN_MS);
  };

  useEffect(() => {
    if (!isOn) closeThis.current();
    return () => closeThis.current();
  }, [isOn]);

  /** For the picture alone. The name under it is a way out. */
  const cover = isOn && {
    onPointerEnter: ({ pointerType, currentTarget }: PointerEvent) => {
      const tile = currentTarget.closest("[data-peek]");
      if (pointerType === "touch" || !tile) return;
      // Asked right away, so the text is often there when the card opens.
      loadBlurb(anime.id, idsAfter(tile)).catch(() => {});
      open(tile);
    },
    onPointerLeave: () => closeThis.current(),
  };
  const trigger = isOn && {
    "data-peek": anime.id,
    "aria-describedby": link ? id : undefined,
    onFocus: ({ currentTarget }: FocusEvent) => currentTarget.matches(":focus-visible") && open(currentTarget),
    onBlur: () => closeThis.current(),
  };
  return {
    trigger: trigger || {},
    cover: cover || {},
    close: closeThis.current,
    card: link && isOn && <Card id={id} anime={anime} as={as} link={link} onClose={closeThis.current} />,
  };
}
