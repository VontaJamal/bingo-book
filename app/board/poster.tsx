import { type CSSProperties, useState } from "react";
import { isPicture } from "../../lib/cover";
import type { Show } from "../../lib/shows";

/** Letters in the longest word, which decides how big a title can be on its tile. */
const longestWord = (label: string) => Math.max(...label.split(/[\s-]+/).map((word) => word.length));

/** The cover every show without a picture gets: focus lines around its title. */
export function NoCover({ label }: { label: string }) {
  return (
    <span className="poster no-cover" aria-hidden="true">
      <span style={{ "--letters": Math.max(longestWord(label), label.length / 3) } as CSSProperties}>{label}</span>
    </span>
  );
}

/** A show's cover, or the standard one when there's no picture or it won't load. */
export function Poster({ show, big = false }: { show: Pick<Show, "label" | "cover">; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  const src = big ? show.cover?.extraLarge : show.cover?.large;
  if (!isPicture(src) || broken) return <NoCover label={show.label} />;
  return <img className="poster" src={src} alt="" draggable={false} loading={big ? "eager" : "lazy"} onError={() => setBroken(true)} />;
}
