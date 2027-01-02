import "./tray.css";
import { type RefObject, useEffect, useRef, useState } from "react";
import { addPage, type Anime, type CategoryId, fetchPage } from "../../lib/catalog";
import { toShow } from "../../lib/shows";
import { useRoom } from "../browse/sideways";
import { useCatalog } from "../browse/use-catalog";
import { findByName, useSavedShows } from "../search/saved-shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { pagesOf } from "../discover/pages-of";

const POPULAR = { category: "popular" as CategoryId };
/** Every anime there is, most popular first. The page comes with most of the first two pages, so those go together. */
const useEverything = pagesOf<Anime>(
  async (page, signal) => {
    const pages = await Promise.all((page === 1 ? [1, 2] : [page + 1]).map((one) => fetchPage(POPULAR, one, signal)));
    return { items: pages.flatMap(({ anime }) => anime), hasMore: pages.at(-1)!.hasMore };
  },
  ({ id }) => id,
);
/** Covers that hold a place while the next ones load. */
const WAITING = 4;

interface Props {
  popular: Anime[];
  /** What they may want to pick, before the popular ones. */
  first: Anime[];
  picked: Anime[];
  isFull: boolean;
  /** Covers of manga instead. Then `popular` and `first` aren't needed. */
  isManga?: boolean;
  onPick: (anime: Anime, tile: Element) => void;
}

/** A row of covers to pick from that goes on for as long as someone does, or whatever someone searches for. */
export function Tray({ popular, first, isManga = false, ...rest }: Props) {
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
          <span className="sr-only">Search for {isManga ? "a manga" : "an anime"}</span>
          <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={rest.isFull ? "Take one off to swap it" : `Search any ${isManga ? "manga" : "anime"}`} disabled={rest.isFull} />
        </label>
        <div className="steps">
          <Step row={row} way={-1} label="Earlier covers" />
          <Step row={row} way={1} label="More covers" />
        </div>
      </div>
      {isManga ? <Manga key={search} search={search} {...list} /> : search ? <Found key={search} search={search} {...list} /> : <Everything first={first} popular={popular} {...list} />}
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

function Everything({ first, popular, ...list }: ListProps & Pick<Props, "first" | "popular">) {
  const { items, hasMore, hasFailed, loadMore } = useEverything("");
  useRoom(list.row, loadMore);
  const all = addPage(popular, items, POPULAR);
  return <Covers anime={[...first, ...all.filter(({ id }) => !first.some((one) => one.id === id))]} isWaiting={hasMore && !hasFailed} {...list} />;
}

type ListProps = Omit<Props, "popular" | "first" | "isManga"> & { row: RefObject<HTMLUListElement | null> };

function Found({ search, ...list }: ListProps & { search: string }) {
  const { anime, status, loadMore } = useCatalog({ search });
  const hasSaved = useSavedShows() > 0;
  const found = findByName(search, anime);
  if (found.length > 0) return <Covers anime={found.slice(0, 30)} {...list} />;
  return (
    <div className="nothing" role="status">
      {(status === "loading" || (status === "ready" && !hasSaved)) && "Looking…"}
      {status === "error" && <>The search didn’t work. <button type="button" className="quiet" onClick={loadMore}>Try again</button></>}
      {status === "ready" && hasSaved && "Nothing yet. Try the whole name, in Japanese or English."}
    </div>
  );
}

/** The popular manga, as far as someone goes, or the ones that fit what they typed. */
function Manga({ search, ...list }: ListProps & { search: string }) {
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { manga: "search", text: search } : { manga: "popular" });
  useRoom(list.row, () => { if (status === "ready" && hasMore) loadMore(); });
  if (anime.length > 0 || (status === "loading" && !search)) return <Covers anime={anime} isWaiting={status === "loading" || (status === "ready" && hasMore)} {...list} />;
  return (
    <div className="nothing" role="status">
      {status === "loading" && "Looking…"}
      {status === "error" && <>The manga didn’t load. <button type="button" className="quiet" onClick={loadMore}>Try again</button></>}
      {status === "ready" && "Nothing yet. Try the whole name, in Japanese or English."}
    </div>
  );
}

function Covers({ anime, isWaiting = false, picked, isFull, onPick, row }: ListProps & { anime: Anime[]; isWaiting?: boolean }) {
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
      {isWaiting && Array.from({ length: WAITING }, (_, i) => <li key={`waiting-${i}`} className="waiting" aria-hidden="true"><span className="art"><span className="poster blank" /></span></li>)}
    </ul>
  );
}
