import { type PointerEvent, useRef, useState } from "react";
import type { Drop } from "../../lib/board";
import type { Grade } from "../../lib/rankings";

export interface Drag {
  name: string;
  x: number;
  y: number;
  /** The `data-drop` value under the pointer, or "" when there isn't one. */
  over: string;
}

const dropAt = (x: number, y: number): string =>
  document.elementFromPoint(x, y)?.closest("[data-drop]")?.getAttribute("data-drop") ?? "";

const parse = (value: string): Drop =>
  value.startsWith("four:") ? { four: Number(value.slice(5)) } : { grade: value as Grade };

/** Mouse and pen dragging. Touch is left alone so that phones can scroll. */
export function useDrag(onDrop: (name: string, to: Drop) => void) {
  const pressed = useRef<{ name: string; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const stop = () => {
    pressed.current = null;
    setDrag(null);
  };

  const area = {
    onPointerDown(event: PointerEvent) {
      const show = (event.target as Element).closest("[data-show]");
      if (!show || event.button !== 0 || event.pointerType === "touch") return;
      event.preventDefault();
      pressed.current = { name: show.getAttribute("data-show") ?? "", x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent) {
      const start = pressed.current;
      if (!start) return;
      const { clientX: x, clientY: y } = event;
      if (!drag && Math.hypot(x - start.x, y - start.y) < 6) return;
      setDrag({ name: start.name, x, y, over: dropAt(x, y) });
      if (y < 80) scrollBy(0, -18);
      else if (y > innerHeight - 110) scrollBy(0, 18);
    },
    onPointerUp(event: PointerEvent) {
      const over = drag ? dropAt(event.clientX, event.clientY) : "";
      if (drag && over) onDrop(drag.name, parse(over));
      stop();
    },
    onPointerCancel: stop,
  };

  return { drag, area };
}
