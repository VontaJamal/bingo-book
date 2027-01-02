import "./choose.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Status } from "../../lib/status";
import { UP_NEXT, WAITING } from "../../lib/watching";
import { calm } from "../board/calm";
import { SIDES, useSide } from "../side";
import { setUpFirst } from "../grade/up-first";

const CHOICES: { status: Exclude<Status, "hidden">; choice: string; tag: string }[] = [
  { status: "seen", choice: "Seen it", tag: "Seen" },
  { status: "watching", choice: "Watching it", tag: "Watching" },
  { status: "wanted", choice: UP_NEXT, tag: UP_NEXT },
];

const READING: Partial<Record<Status, { choice: string; tag: string }>> = { seen: { choice: "Read it", tag: "Read" }, watching: { choice: "Reading it", tag: "Reading" } };

const tagOf = (status: Status, isComing: boolean, isManga: boolean) =>
  (isManga && READING[status]?.tag) || (status === "hidden" ? "Hidden" : isComing && status === "wanted" ? WAITING.tag : CHOICES.find((one) => one.status === status)?.tag);

/** A second click this soon was part of the first one. */
const DOUBLE_MS = 700;

/** Where they are with a show, in the corner of its cover. */
export function StatusTag({ status, isComing = false }: { status: Status; isComing?: boolean }) {
  return <span className="status">{tagOf(status, isComing, useSide() === "manga")}</span>;
}

interface Props {
  title: string;
  status: Status | undefined;
  /** The show's name on the board, to grade it first. */
  name: string;
  /** Nobody can have seen it yet, or be watching it. */
  isComing: boolean;
  onChoose: (to: Status | null) => void;
}

/** The corner of a cover, which asks where they are with the show. Nothing is saved until they say. */
export function Choose({ title, status, name, isComing, onChoose }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const side = useSide();
  const isManga = side === "manga";
  const ask = isManga ? "Read it, reading it or up next?" : isComing ? "Waiting on it, or hide it?" : "Seen it, watching it, up next or hide it?";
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
        aria-label={isOpen ? "Close" : status ? `${tagOf(status, isComing, isManga)}: ${title}. Change it` : `Add ${title}: ${ask.toLowerCase()}`}
        title={isOpen ? "Close" : status ? "Change it" : ask}
        onClick={() => {
          if (isOpen && performance.now() - openedAt.current < DOUBLE_MS) return;
          openedAt.current = performance.now();
          setIsOpen(!isOpen);
        }}
      >
        {status && !isOpen ? <StatusTag key={status} status={status} isComing={isComing} /> : <span className="plus" aria-hidden="true">{!isOpen && "Add"}</span>}
      </button>
      {isOpen && (
        <div ref={choices} className="choices" data-one={(isComing && status !== "seen" && status !== "watching") || undefined} role="group" aria-label={title}>
          {status === "seen" ? (
            <>
              <Link href={SIDES[side].grade} onClick={() => setUpFirst(name)}>Grade it</Link>
              <button type="button" onClick={() => choose(null)}>{isManga ? "Not read" : "Not seen"}</button>
            </>
          ) : (
            // One they already said stays, so there's a way to take it back.
            CHOICES.filter(({ status: to }) => !isComing || to === "wanted" || to === status).map(({ status: to, choice }) => (
              <button key={to} type="button" onClick={() => choose(to === status ? null : to)}>{to === status ? "Take it off" : isComing ? WAITING.choice : (isManga && READING[to]?.choice) || choice}</button>
            ))
          )}
          {/* Beside the way out and not in line with the rest, so nobody hides a show they wanted to add. */}
          {status !== "seen" && !isManga && (
            <button type="button" className="hide" aria-label={`${status === "hidden" ? "Unhide" : "Hide"} ${title}`} onClick={() => choose(status === "hidden" ? null : "hidden")}>{status === "hidden" ? "Unhide" : "Hide"}</button>
          )}
        </div>
      )}
    </div>
  );
}
