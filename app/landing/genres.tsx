import { animate, spring, stagger } from "animejs";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { CATEGORIES } from "../../lib/catalog";
import type { Genre } from "../../lib/landing";
import { toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";

const nameOf = (id: string | undefined) => CATEGORIES.find((category) => category.id === id)?.name;

/** The genre they clicked. It's still picked when they come back from one of its shows. */
let picked: string | undefined;

/** Genres as a big slanted menu. Pointing at one deals its covers, until they click one. Then only another click changes it. */
export function Genres({ genres }: { genres: Genre[] }) {
  const [on, setOn] = useState(picked ?? genres[0]?.id);
  const hand = useRef<HTMLUListElement>(null);
  const dealt = useRef(on);

  useLayoutEffect(() => {
    if (dealt.current === on || !hand.current) return;
    dealt.current = on;
    if (!calm()) animate(hand.current.children, { x: [120, 0], opacity: [0, 1], delay: stagger(35), ease: spring({ stiffness: 300, damping: 23 }) });
  }, [on]);

  const preview = (id: string) => { if (!picked) setOn(id); };
  const pick = (id: string) => {
    picked = id;
    setOn(id);
  };

  return (
    <div className="genres">
      <div className="names" role="group" aria-label="Genres">
        {genres.map(({ id }) => (
          <button key={id} type="button" aria-pressed={id === on} onPointerEnter={(event) => { if (event.pointerType === "mouse") preview(id); }} onFocus={() => preview(id)} onClick={() => pick(id)}>
            <span>{nameOf(id)}</span>
          </button>
        ))}
      </div>
      <ul key={on} ref={hand} className="hand" aria-label={nameOf(on)}>
        {genres.find(({ id }) => id === on)?.anime.map((anime) => (
          <li key={anime.id}>
            <Link href={`/anime?id=${anime.id}&from=discover`}>
              <span className="art"><Poster show={toShow(anime)} big isLazy /></span>
              <span className="name">{anime.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
