import "./choose.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Status } from "../../lib/status";
import { UP_NEXT } from "../../lib/watching";
import { calm } from "../board/calm";
import { setUpFirst } from "../grade/up-first";

const CHOICES: { status: Status; choice: string; tag: string }[] = [
  { status: "seen", choice: "Seen it", tag: "Seen" },
  { status: "watching", choice: "Watching it", tag: "Watching" },
  { status: "wanted", choice: UP_NEXT, tag: UP_NEXT },
];

/** A second click this soon was part of the first one. */
const DOUBLE_MS = 700;

/** Where they are with a show, in the corner of its cover. */
export function StatusTag({ status }: { status: Status }) {
  return <span className="status">{CHOICES.find((one) => one.status === status)?.tag}</span>;
}

interface Props {
  title: string;
  status: Status | undefined;
  /** The show's name on the board, to grade it first. */
  name: string;
  onChoose: (to: Status | null) => void;
}

/** The corner of a cover, which asks where they are with the show. Nothing is saved until they say. */
export function Choose({ title, status, name, onChoose }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLButtonElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const openedAt = useRef(-DOUBLE_MS);
  const chosenAt = useRef(-DOUBLE_MS);

  useEffect(() => {
    if (!isOpen) return;
    // Near the bottom of the screen, some of them would be out of sight.
    choices.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: calm() ? "instant" : "smooth" });
    const onPointer = ({ target }: PointerEvent) => root.current?.contains(target as Node) || setIsOpen(false);
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setIsOpen(false);
      corner.current?.focus();
    };
    addEventListener("pointerdown", onPointer);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("pointerdown", onPointer);
      removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  // The choices close under the pointer, so the second half of a double click would open the show's page.
  useEffect(() => {
    const tile = root.current?.parentElement;
    const onClick = (event: MouseEvent) => {
      if (performance.now() - chosenAt.current > DOUBLE_MS) return;
      event.preventDefault();
      event.stopPropagation();
    };
    tile?.addEventListener("click", onClick, true);
    return () => tile?.removeEventListener("click", onClick, true);
  }, []);

  const choose = (to: Status | null) => {
    chosenAt.current = performance.now();
    setIsOpen(false);
    corner.current?.focus({ preventScroll: true });
    onChoose(to);
  };

  return (
    <div
      ref={root}
      className="stands"
      data-open={isOpen || undefined}
      onBlur={({ relatedTarget }) => relatedTarget && !root.current?.contains(relatedTarget) && setIsOpen(false)}
    >
      <button
        ref={corner}
        type="button"
        className="corner"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close" : status ? `${title}: ${CHOICES.find((one) => one.status === status)?.tag}. Change it` : `${title}: seen it, watching it, or up next?`}
        title={isOpen ? "Close" : status ? "Change it" : "Seen it, watching it, or up next?"}
        onClick={() => {
          if (isOpen && performance.now() - openedAt.current < DOUBLE_MS) return;
          openedAt.current = performance.now();
          setIsOpen(!isOpen);
        }}
      >
        {status && !isOpen ? <StatusTag key={status} status={status} /> : <span className="plus" aria-hidden="true" />}
      </button>
      {isOpen && (
        <div ref={choices} className="choices" role="group" aria-label={title}>
          {status === "seen" ? (
            <>
              <Link href="/grade" onClick={() => setUpFirst(name)}>Grade it</Link>
              <button type="button" onClick={() => choose(null)}>Not seen</button>
            </>
          ) : (
            CHOICES.map(({ status: to, choice }) => (
              <button key={to} type="button" onClick={() => choose(to === status ? null : to)}>{to === status ? "Take it off" : choice}</button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
