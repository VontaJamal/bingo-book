import { animate, spring } from "animejs";
import { type CSSProperties, type PointerEvent, type ReactNode, useRef } from "react";
import { calm } from "../../board/calm";

/** The cover as a book to turn with the pointer. Manga opens from the right, so that's where the spine is. */
export function Volume({ title, color, children }: { title: string; color: string | null; children: ReactNode }) {
  const book = useRef<HTMLDivElement>(null);
  const hold = useRef<{ x: number; from: number } | null>(null);
  const angle = useRef(0);
  const turn = (to: number) => {
    angle.current = to;
    if (book.current) book.current.style.transform = `rotateY(${to}deg)`;
  };

  const settle = () => {
    if (!hold.current) return;
    hold.current = null;
    const now = { at: angle.current };
    if (calm()) return turn(0);
    animate(now, { at: 0, ease: spring({ stiffness: 120, damping: 12 }), onUpdate: () => hold.current || turn(now.at) });
  };
  return (
    <div
      className="volume"
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        hold.current = { x: event.clientX, from: angle.current };
      }}
      onPointerMove={({ clientX }) => hold.current && turn(Math.max(-75, Math.min(75, hold.current.from + (clientX - hold.current.x) * 0.45)))}
      onPointerUp={settle}
      onPointerCancel={settle}
    >
      <div ref={book} className="book" style={{ "--c": color ?? "#e8160c" } as CSSProperties}>
        <span className="face">{children}</span>
        <span className="spine" aria-hidden="true"><b>{title}</b></span>
        <span className="leaves" aria-hidden="true" />
      </div>
    </div>
  );
}
