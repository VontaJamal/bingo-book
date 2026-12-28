import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import { calm } from "../board/calm";

interface Props {
  title: string;
  /** For the row itself. */
  className: string;
  children: ReactNode;
  /** Called while someone gets close to the end, more than once, so there can be more before they're there. */
  onNearEnd?: () => void;
}

/** How many times its own width a row still has to go when it's time for more. */
const NEAR = 2;

/** A titled row that goes on past the right edge. Fingers swipe it, and a mouse, which often can't scroll sideways, gets arrows. */
export function Sideways({ title, className, children, onNearEnd }: Props) {
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const room = useRoom(row, onNearEnd);
  return (
    <section className="mt-7" aria-labelledby={id}>
      <div className="flex min-h-[3.75rem] items-end justify-between gap-6 sm:min-h-12">
        <h2 id={id} className="text-2xl leading-tight font-bold">{title}</h2>
        <Arrows row={row} room={room} title={title} />
      </div>
      <div ref={row} className={`sideways ${className}`}>{children}</div>
    </section>
  );
}

interface Room {
  before: boolean;
  after: boolean;
}

/** Whether there's more of the row on either side. Asks for more while someone gets close to the end. */
export function useRoom(row: RefObject<HTMLElement | null>, onNearEnd?: () => void): Room {
  const [room, setRoom] = useState<Room>({ before: false, after: false });
  const nearEnd = useRef(onNearEnd);
  useEffect(() => void (nearEnd.current = onNearEnd));

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const look = () => {
      const before = element.scrollLeft > 1;
      const left = element.scrollWidth - element.clientWidth - element.scrollLeft;
      const after = left > 1;
      // Not before they've scrolled, or opening the page would ask for every row at once.
      if (before && left < element.clientWidth * NEAR) nearEnd.current?.();
      setRoom((was) => (was.before === before && was.after === after ? was : { before, after }));
    };
    look();
    element.addEventListener("scroll", look, { passive: true });
    const resized = new ResizeObserver(look);
    resized.observe(element);
    // The row keeps its size when a show leaves it, but what's in it doesn't.
    const changed = new MutationObserver(look);
    changed.observe(element, { childList: true });
    return () => {
      element.removeEventListener("scroll", look);
      resized.disconnect();
      changed.disconnect();
    };
  }, [row]);

  return room;
}

function Arrows({ row, room, title }: { row: RefObject<HTMLElement | null>; room: Room; title: string }) {
  /** Moves on by as many as fit, so nothing is skipped and the first one is never cut in half. */
  const go = (way: 1 | -1) => {
    const element = row.current;
    if (!element) return;
    const { paddingLeft, paddingRight } = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const start = box.left + parseFloat(paddingLeft);
    const end = box.right - parseFloat(paddingRight);
    const all = [...element.children].map((child) => child.getBoundingClientRect());
    const first = way > 0
      ? all.find(({ left, right }) => left > start + 1 && right > end + 1)
      : all.find(({ left }) => left >= start - (end - start) - 1);
    if (first) element.scrollBy({ left: first.left - start, behavior: calm() ? "instant" : "smooth" });
  };

  if (!room.before && !room.after) return null;
  return (
    <div className="arrows">
      {([-1, 1] as const).map((way) => {
        const isOff = way < 0 ? !room.before : !room.after;
        return (
          // Not `disabled`, which would drop the keyboard's place at the end of the row.
          <button key={way} type="button" className="site-button" aria-disabled={isOff} aria-label={`${way < 0 ? "Back" : "More"}: ${title}`} onClick={() => isOff || go(way)}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="5">
              <path d={way < 0 ? "M18 3L8 13l10 10" : "M8 3l10 10L8 23"} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
