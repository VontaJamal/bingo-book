import { type RefObject, useEffect, useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { toShow } from "../../lib/shows";
import { useCatalog } from "../browse/use-catalog";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";

interface Props {
  popular: Anime[];
  /** What they may want to pick, before the popular ones. */
  first: Anime[];
  picked: Anime[];
  isFull: boolean;
  onPick: (anime: Anime, tile: Element) => void;
}

/** A row of covers to pick from, or whatever someone searches for. */
export function Tray({ popular, first, ...rest }: Props) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const text = typed.trim();
    const timer = setTimeout(() => setSearch(text), text ? 350 : 0);
    return () => clearTimeout(timer);
  }, [typed]);

  useEffect(() => { if (first.length > 0) row.current?.scrollTo({ left: 0, behavior: "instant" }); }, [first]);

  const list = { ...rest, row };
  return (
    <div className="tray">
      <div className="tools">
        <label>
          <span className="sr-only">Search for an anime</span>
          <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={rest.isFull ? "Take one off to swap it" : "Search any anime"} disabled={rest.isFull} />
        </label>
        <div className="steps">
          <Step row={row} way={-1} label="Earlier covers" />
          <Step row={row} way={1} label="More covers" />
        </div>
      </div>
      {search ? <Found key={search} search={search} {...list} /> : <Covers anime={[...first, ...popular.filter(({ id }) => !first.some((one) => one.id === id))]} {...list} />}
    </div>
  );
}

function Step({ row, way, label }: { row: RefObject<HTMLUListElement | null>; way: 1 | -1; label: string }) {
  const go = () => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: calm() ? "instant" : "smooth" });
  return (
    <button type="button" className="go" onClick={go} aria-label={label}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="5">
        <path d={way > 0 ? "M8 3l10 10L8 23" : "M18 3L8 13l10 10"} />
      </svg>
    </button>
  );
}

type ListProps = Omit<Props, "popular" | "first"> & { row: RefObject<HTMLUListElement | null> };

function Found({ search, ...list }: ListProps & { search: string }) {
  const { anime, status, loadMore } = useCatalog({ search });
  if (anime.length > 0) return <Covers anime={anime.slice(0, 30)} {...list} />;
  return (
    <div className="nothing" role="status">
      {status === "loading" && "Looking…"}
      {status === "error" && <>The search didn’t work. <button type="button" className="quiet" onClick={loadMore}>Try again</button></>}
      {status === "ready" && "Nothing by that name. Try the Japanese or English title."}
    </div>
  );
}

function Covers({ anime, picked, isFull, onPick, row }: ListProps & { anime: Anime[] }) {
  return (
    <ul ref={row} className="sideways" data-full={isFull || undefined}>
      {anime.map((one) => {
        const isPicked = picked.some(({ id }) => id === one.id);
        return (
          <li key={one.id}>
            <button
              type="button"
              aria-disabled={isPicked || isFull}
              data-picked={isPicked || undefined}
              onClick={(event) => { if (!isPicked && !isFull) onPick(one, event.currentTarget); }}
            >
              <span className="art"><Poster show={toShow(one)} /></span>
              <span className="name">{one.title}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
