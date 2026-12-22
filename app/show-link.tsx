import Link from "next/link";
import { type PointerEvent, useState } from "react";
import type { Show } from "../lib/shows";
import { Poster } from "./board/poster";

const COVER = { width: 168, height: 252 };
const ROOM = 16;

/** A show's name in a line of text. Pointing at it, or reaching it with the keyboard, shows its cover. */
export function ShowLink({ show, className }: { show: Pick<Show, "href" | "label" | "cover">; className?: string }) {
  const [at, setAt] = useState<{ isBelow: boolean; shift: number } | null>(null);

  const open = (link: Element) => {
    const { left, top } = link.getBoundingClientRect();
    setAt({
      isBelow: top < COVER.height + ROOM * 2,
      shift: Math.min(0, innerWidth - ROOM - COVER.width - left),
    });
  };

  return (
    <span className="peek">
      <Link
        href={show.href}
        className={className}
        // A finger opens the page. There's nothing to point with.
        onPointerEnter={(event: PointerEvent) => event.pointerType !== "touch" && open(event.currentTarget)}
        onPointerLeave={() => setAt(null)}
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && open(event.currentTarget)}
        onBlur={() => setAt(null)}
        onKeyDown={(event) => event.key === "Escape" && setAt(null)}
      >
        {show.label}
      </Link>
      {at && (
        <span className="peek-cover" data-below={at.isBelow || undefined} style={{ ...COVER, left: at.shift }} aria-hidden="true">
          <span><Poster show={show} /></span>
        </span>
      )}
    </span>
  );
}
