import { type CSSProperties, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { isPicture, toTint } from "../../lib/cover";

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

interface PosterProps {
  show: { label: string; cover: { large: string; extraLarge: string; color?: string | null } | null };
  big?: boolean;
  /** Waits until it's nearly on screen. Big ones load right away unless this is set. */
  isLazy?: boolean;
}

/** A show's cover, or the standard one when there's no picture or none will load. */
export function Poster({ show: { label, cover }, big = false, isLazy = !big }: PosterProps) {
  const [broken, setBroken] = useState<string[]>([]);
  const src = (big ? [cover?.extraLarge, cover?.large] : [cover?.large]).find((url) => isPicture(url) && !broken.includes(url));

  // A picture can fail before the page is ready to hear about it. Asking again makes it say so.
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (src && image.current?.complete && image.current.naturalWidth === 0) image.current.src = src;
  }, [src]);

  if (!src) return <NoCover label={label} />;
  // A big cover takes seconds on a slow connection, so the small one stands behind it until then.
  const small = big && src !== cover?.large && isPicture(cover?.large) && !broken.includes(cover.large) ? cover.large : null;
  if (small && !isLazy) preload(small, { as: "image", fetchPriority: "high" });
  const behind = { backgroundColor: toTint(cover?.color), ...(small && { backgroundImage: `url(${JSON.stringify(small)})` }) };
  return <img ref={image} className="poster" style={behind} src={src} alt="" draggable={false} loading={isLazy ? "lazy" : "eager"} fetchPriority={small ? "low" : "auto"} decoding="async" onError={() => setBroken([...broken, src])} />;
}
