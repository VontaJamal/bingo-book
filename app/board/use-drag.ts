import { type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import type { Drop } from "../../lib/board";
import type { Point } from "../../lib/grade-pad";
import type { Grade } from "../../lib/rankings";
import type { Side } from "../../lib/shelf";

export interface Drag {
  name: string;
  /** Where it was picked up. */
  from: Point;
  /** The `data-drop` value under the pointer, or "" when there isn't one. */
  over: string;
}

/** How close to the top or bottom of the window the page starts to scroll, and how fast at the very edge. */
const EDGE = 110;
const PIXELS_PER_MS = 1.4;

/** In a small window the grades can open right where a cover is picked up. Letting go this close to there isn't choosing one. */
const NEAR_START = 48;

const isOnScale = ({ x, y }: Point): boolean => !!document.elementFromPoint(x, y)?.closest(".scale");

/** The other side's board can be on the same page, and it isn't a place for this one's covers. */
const dropAt = (side: Side, at: Point, from: Point): string => {
  if (Math.hypot(at.x - from.x, at.y - from.y) < NEAR_START && isOnScale(at)) return "";
  const under = document.elementFromPoint(at.x, at.y);
  if (under?.closest("[data-board]")?.getAttribute("data-board") !== side) return "";
  return under.closest("[data-drop]")?.getAttribute("data-drop") ?? "";
};

const parse = (value: string): Drop =>
  value.startsWith("four:") ? { four: Number(value.slice(5)) } : { grade: value as Grade };

/** How much closer to the edge than where it was picked up a cover has to go before the page scrolls. */
const FURTHER = 0.25;

/** -1 at the top edge, 1 at the bottom edge, and 0 anywhere that isn't near one. */
const pull = (y: number): number => {
  if (y < EDGE) return Math.max(-1, (y - EDGE) / EDGE);
  return Math.min(1, Math.max(0, (y - (innerHeight - EDGE)) / EDGE));
};

/** A cover picked up near an edge isn't asking to scroll. Pushing it further that way is. */
const scrollSpeed = (y: number, from: number): number => {
  const speed = pull(y);
  const start = pull(from);
  const isAsking = speed * start <= 0 || Math.abs(speed) >= Math.min(0.95, Math.abs(start) + FURTHER);
  return isAsking ? speed * PIXELS_PER_MS : 0;
};

/**
 * Mouse and pen dragging. Touch is left alone so that phones can scroll, and every show's
 * page changes its grade without dragging. Escape puts the show back.
 */
export function useDrag(side: Side, onDrop: (name: string, to: Drop, at: Point) => void) {
  const pressed = useRef<(Point & { name: string }) | null>(null);
  const justDragged = useRef(false);
  /** Where the pointer is. It changes too often to be state. */
  const pointer = useRef<Point>({ x: 0, y: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);

  const stop = () => {
    pressed.current = null;
    setDrag(null);
  };
  const look = () => {
    setDrag((now) => {
      const over = now && dropAt(side, pointer.current, now.from);
      return now && over !== null && now.over !== over ? { ...now, over } : now;
    });
  };

  const isDragging = drag !== null;
  const fromY = drag?.from.y ?? 0;
  useEffect(() => {
    if (!isDragging) return;
    // The page keeps scrolling while the pointer rests near an edge.
    let frame = 0;
    let before = performance.now();
    const scroll = (now: number) => {
      const speed = scrollSpeed(pointer.current.y, fromY);
      // The grades are all in view, so nothing has to move under someone who's choosing from it.
      if (speed !== 0 && !isOnScale(pointer.current)) {
        scrollBy(0, speed * Math.min(50, now - before));
        look();
      }
      before = now;
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && stop();
    addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("keydown", onKey);
    };
  }, [isDragging, fromY]);

  const area = {
    onPointerDown(event: PointerEvent) {
      justDragged.current = false;
      const show = (event.target as Element).closest("[data-show]");
      if (!show || event.button !== 0 || event.pointerType === "touch") return;
      pressed.current = { name: show.getAttribute("data-show") ?? "", x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent) {
      const start = pressed.current;
      if (!start) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      if (drag) return look();
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
      justDragged.current = true;
      // So that letting go outside the window still counts.
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({ name: start.name, from: pointer.current, over: dropAt(side, pointer.current, pointer.current) });
    },
    onPointerUp(event: PointerEvent) {
      const at = { x: event.clientX, y: event.clientY };
      const over = drag ? dropAt(side, at, drag.from) : "";
      if (drag && over) onDrop(drag.name, parse(over), at);
      stop();
    },
    onPointerCancel: stop,
    // Letting go on the link that was picked up counts as a click. Don't open it.
    onClickCapture(event: MouseEvent) {
      if (justDragged.current) event.preventDefault();
      justDragged.current = false;
    },
    // The browser would drag the link itself.
    onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
  };

  return { drag, pointer, area };
}
