import { type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import type { Drop } from "../../lib/board";
import type { Point } from "../../lib/drag";
import type { Grade } from "../../lib/rankings";
import type { Side } from "../../lib/shelf";

export interface Drag {
  name: string;
  /** Where it was picked up. */
  from: Point;
  /** The `data-drop` value under the pointer, or "" when there isn't one. */
  over: string;
}

/** The board can come up right under the pointer, so letting go this close to where a cover was picked up isn't choosing a place. */
const NEAR_START = 40;

/** A place on the board that came up, or the empty place of Mt. Rushmore on the page behind it, which also says to drop one there. */
const dropAt = ({ x, y }: Point, side: Side): string => {
  const under = document.elementsFromPoint(x, y);
  const place = under[0]?.closest(".sheet")
    ? under[0].closest("[data-drop]")
    : under.map((one) => one.closest(`[data-board="${side}"] :is(.room, .spot)[data-drop]`)).find(Boolean);
  return place?.getAttribute("data-drop") ?? "";
};

const parse = (value: string): Drop =>
  value.startsWith("four:") ? { four: Number(value.slice(5)) } : { grade: value as Grade };

/**
 * Mouse and pen dragging. Touch is left alone so that phones can scroll, and every show's
 * page changes its grade without dragging. Escape puts the show back.
 */
export function useDrag(side: Side, onDrop: (name: string, to: Drop) => void) {
  const pressed = useRef<(Point & { name: string }) | null>(null);
  const justDragged = useRef(false);
  const hasLeft = useRef(false);
  /** Where the pointer is. It changes too often to be state. */
  const pointer = useRef<Point>({ x: 0, y: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The last drag, until the board has gone away again. */
  const [ended, setEnded] = useState<{ name: string; at: Point } | null>(null);

  const stop = () => {
    pressed.current = null;
    if (drag) setEnded({ name: drag.name, at: { ...pointer.current } });
    setDrag(null);
  };
  /** What's under the pointer, once it has left the place where the cover was picked up. From then on, going back there counts. */
  const look = (at: Point, from: Point): string => {
    hasLeft.current ||= Math.hypot(at.x - from.x, at.y - from.y) >= NEAR_START;
    return hasLeft.current ? dropAt(at, side) : "";
  };

  const isDragging = drag !== null;
  useEffect(() => {
    if (!isDragging) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && stop();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
    // `stop` only needs the name, which stays the same for the whole drag.
  }, [isDragging]);

  const area = {
    onPointerDown(event: PointerEvent) {
      justDragged.current = false;
      const show = (event.target as Element).closest("[data-show]");
      // The other side's board can be on the same page, and its covers are its own.
      if (show?.closest("[data-board]") !== event.currentTarget.closest("[data-board]")) return;
      if (!show || event.button !== 0 || event.pointerType === "touch") return;
      pressed.current = { name: show.getAttribute("data-show") ?? "", x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent) {
      const start = pressed.current;
      if (!start) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      if (drag) {
        const over = look(pointer.current, drag.from);
        setDrag((now) => (now && now.over !== over ? { ...now, over } : now));
        return;
      }
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
      justDragged.current = true;
      hasLeft.current = false;
      // So that letting go outside the window still counts.
      event.currentTarget.setPointerCapture(event.pointerId);
      setEnded(null);
      setDrag({ name: start.name, from: pointer.current, over: "" });
    },
    onPointerUp(event: PointerEvent) {
      pointer.current = { x: event.clientX, y: event.clientY };
      const over = drag ? look(pointer.current, drag.from) : "";
      if (drag && over) onDrop(drag.name, parse(over));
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

  return { drag, ended, onClosed: () => setEnded(null), pointer, area };
}
