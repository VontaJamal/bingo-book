import { animate, spring, stagger } from "animejs";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { CATEGORIES } from "../../lib/catalog";
import type { Genre } from "../../lib/landing";
import { toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";

const nameOf = (id: string | undefined) => CATEGORIES.find((category) => category.id === id)?.name;

/** Genres as a big slanted menu. Pointing at one deals its covers. */
export function Genres({ genres, onLeave }: { genres: Genre[]; onLeave: () => void }) {
  const [on, setOn] = useState(genres[0]?.id);
  const hand = useRef<HTMLUListElement>(null);
  const dealt = useRef(on);

  useLayoutEffect(() => {
    if (dealt.current === on || !hand.current) return;
    dealt.current = on;
    if (!calm()) animate(hand.current.children, { x: [120, 0], opacity: [0, 1], delay: stagger(35), ease: spring({ stiffness: 300, damping: 23 }) });
  }, [on]);

  return (
    <div className="genres">
      <div className="names" role="group" aria-label="Genres">
        {genres.map(({ id }) => (
          <button key={id} type="button" aria-pressed={id === on} onPointerEnter={(event) => { if (event.pointerType === "mouse") setOn(id); }} onFocus={() => setOn(id)} onClick={() => setOn(id)}>
            <span>{nameOf(id)}</span>
          </button>
        ))}
      </div>
      <ul key={on} ref={hand} className="hand" aria-label={nameOf(on)}>
        {genres.find(({ id }) => id === on)?.anime.map((anime) => (
          <li key={anime.id}>
            <Link href={`/anime?id=${anime.id}&from=discover`} onClick={onLeave}>
              <span className="art"><Poster show={toShow(anime)} big isLazy /></span>
              <span className="name">{anime.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
