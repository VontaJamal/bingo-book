import "./pick-four-dialog.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { byRank, SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { searched } from "../../lib/search";
import { oneEach } from "../../lib/seasons";
import { type Show, toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { findWhole } from "../board/find-franchise";
import { Poster } from "../board/poster";
import { useDebounced } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { standOnceFound, type useCollection } from "../collection";
import { Cross } from "../landing/cross";
import { flyFrom } from "../landing/fly";
import { findByName, useSavedShows } from "../search/saved-shows";
import { isSameShow, showOf } from "../use-seasons";

/** Nobody waits for the franchise of what they picked, so it can take its time. */
const PATIENCE_MS = 30_000;
/** More loads this long before someone gets to the end. */
const AHEAD = "900px";
const MOST_FOUND = 40;
/** What to do, by how many are picked. */
const TO_GO = ["Tap a cover to put it up.", "One down. Three to go.", "Halfway there. Two to go.", "Last one. Make it count.", "That’s all four."];

/** A cover on the wall. `anime` is for a show that may not be on their list yet. */
interface Tile {
  show: Show;
  anime: Anime | null;
}

interface Props {
  collection: ReturnType<typeof useCollection>;
  onClose: () => void;
}

/** Everything they have: the best ones first, then what has no grade yet, and then their watch list. */
function tilesOf({ shows, board, watchList }: Props["collection"]): Tile[] {
  const rank = new Map(byRank(board).map((name, i) => [name, i]));
  const placeOf = ({ name }: Show) => rank.get(name) ?? rank.size;
  const mine = [...shows].sort((a, b) => placeOf(a) - placeOf(b)).map((show) => ({ show, anime: null }));
  const wanted = watchList.filter(({ id }) => !shows.some((show) => show.id === id)).map((anime) => ({ show: toShow(anime), anime }));
  return [...mine, ...wanted];
}

/**
 * A wall of covers under the four spots. A tap puts a show up, and another one takes it down. The covers never move
 * while someone picks. Each pick is saved right away, for its whole franchise.
 */
export function PickFourDialog({ collection, onClose }: Props) {
  const { shows, board, find, isHidden, putUp, place } = collection;
  const dialog = useRef<HTMLDialogElement>(null);
  const spots = useRef<HTMLOListElement>(null);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState("");
  /** Theirs, the way they were when this opened, so nothing jumps to the front once it's picked. */
  const [theirs] = useState(() => tilesOf(collection));
  /** What takes down a show that went up in here, by its name. */
  const ways = useRef(new Map<string, () => void>());
  /** Where the last cover was tapped, so that it can fly from there. */
  const from = useRef<{ name: string; box: DOMRect } | null>(null);

  const four = board.four.flatMap((name) => shows.find((show) => show.name === name) ?? []);
  const isFull = board.four.length >= SPOTS;
  const search = useDebounced(typed.trim(), 300);
  useSavedShows(); // So they're in by the time someone searches.

  useEffect(() => dialog.current?.showModal(), []);
  useLayoutEffect(() => {
    const flight = from.current;
    from.current = null;
    const spot = flight && spots.current?.querySelector<HTMLElement>(`[data-name="${CSS.escape(flight.name)}"]`);
    if (spot && !calm()) flyFrom(spot, flight.box);
  }, [board.four]);

  const takeDown = ({ name, label }: Show) => {
    const way = ways.current.get(name);
    ways.current.delete(name);
    if (way) way();
    else place(name, { grade: "S" });
    setSaid(way ? `${label} is off your Mt. Rushmore.` : `${label} is off your Mt. Rushmore and in S now.`);
  };

  const tap = ({ show, anime }: Tile, tile: Element) => {
    const up = four.find(({ name }) => name === show.name);
    if (up) return takeDown(up);
    if (isFull) return setSaid("Take one off to swap it.");
    from.current = { name: show.name, box: tile.getBoundingClientRect() };
    ways.current.set(show.name, putUp(show.name, anime));
    setTyped(""); // Back to the wall, for the next one.
    setSaid(`${show.label} is on your Mt. Rushmore.`);
    void findWhole(show, PATIENCE_MS).then((as) => as && standOnceFound(show.name, as));
  };

  const wall = { isUp: ({ name }: Show) => board.four.includes(name), isFull, onTap: tap };
  return (
    <dialog ref={dialog} closedby="closerequest" className="wall" aria-labelledby="wall" onClose={onClose}>
      <header>
        <div>
          {/* The focus starts here, because in the search it would bring up a phone's keyboard. */}
          <h2 id="wall" tabIndex={-1} autoFocus>{isFull ? "Your Mt. Rushmore" : "Pick your four"}</h2>
          <p>{TO_GO[board.four.length]}</p>
        </div>
        <button type="button" className="go" data-ready={isFull || undefined} onClick={() => dialog.current?.close()}>Done</button>
      </header>
      <ol ref={spots} aria-label="Mt. Rushmore">
        {Array.from({ length: SPOTS }, (_, i) => {
          const show = four[i];
          return show ? (
            <li key={show.name} data-name={show.name}>
              <button type="button" onClick={() => takeDown(show)} aria-label={`Take ${show.label} off`}>
                <span className="art"><Poster show={show} big /></span>
                <span className="cross" aria-hidden="true"><Cross /></span>
              </button>
            </li>
          ) : <li key={i} aria-hidden="true"><span className="art"><span className="empty">{i + 1}</span></span></li>;
        })}
      </ol>
      <label>
        <span className="sr-only">Search for an anime</span>
        <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Or search any anime" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
      </label>
      <p className="sr-only" role="status">{said}</p>
      {/* The wall stays where it was while they search. */}
      <div className="rack" hidden={!!search}>
        {theirs.length > 0 && <h3>Yours</h3>}
        {theirs.length > 0 && <Covers tiles={theirs} {...wall} />}
        <Popular theirs={theirs} find={find} isHidden={isHidden} hasTitle={theirs.length > 0} {...wall} />
      </div>
      {search && <div className="rack"><Found key={search} search={search} theirs={theirs} find={find} {...wall} /></div>}
    </dialog>
  );
}

interface WallProps {
  isUp: (show: Show) => boolean;
  isFull: boolean;
  onTap: (tile: Tile, element: Element) => void;
}
type From = { theirs: Tile[] } & Pick<Props["collection"], "find">;

const toTile = (find: From["find"]) => (anime: Anime): Tile => ({ show: find(anime.id) ?? toShow(anime), anime });

/** Every anime there is, most popular first, for as long as someone scrolls. */
function Popular({ theirs, find, isHidden, hasTitle, ...wall }: WallProps & From & Pick<Props["collection"], "isHidden"> & { hasTitle: boolean }) {
  const { anime, status, hasMore, loadMore } = useCatalog({ category: "popular" });
  const end = useRef<HTMLDivElement>(null);
  const more = useRef(loadMore);
  useEffect(() => void (more.current = loadMore));

  // A new one for each page, because one that's still close to the end has nothing new to say.
  useEffect(() => {
    if (status !== "ready" || !hasMore || !end.current) return;
    const near = new IntersectionObserver((entries) => { if (entries.some(({ isIntersecting }) => isIntersecting)) more.current(); }, { root: end.current.parentElement, rootMargin: `0px 0px ${AHEAD}` });
    near.observe(end.current);
    return () => near.disconnect();
  }, [status, hasMore, anime.length]);

  const tiles = useMemo(
    () => oneEach(anime.filter((one) => !isHidden(one) && !theirs.some(({ show }) => show.id !== null && isSameShow(show.id, one.id))), showOf, "earliest").map(toTile(find)),
    [anime, theirs, find],
  );
  return (
    <>
      {hasTitle && tiles.length > 0 && <h3>Popular</h3>}
      <Covers tiles={tiles} {...wall} />
      <div ref={end} />
      {status === "error" && <p>More covers didn’t load. <button type="button" className="quiet" onClick={loadMore}>Try again</button></p>}
    </>
  );
}

function Found({ search, theirs, find, ...wall }: WallProps & From & { search: string }) {
  const { anime, status, loadMore } = useCatalog({ search });
  const hasSaved = useSavedShows() > 0;
  const mine = searched(theirs, search, ({ show }) => [show.label]);
  const others = findByName(search, anime).map(toTile(find)).filter(({ show }) => !mine.some((one) => one.show.name === show.name));
  const tiles = [...mine, ...others].slice(0, MOST_FOUND);
  if (tiles.length > 0) return <Covers tiles={tiles} {...wall} />;
  return (
    <p role="status">
      {(status === "loading" || (status === "ready" && !hasSaved)) && "Looking…"}
      {status === "error" && <>The search didn’t work. <button type="button" className="quiet" onClick={loadMore}>Try again</button></>}
      {status === "ready" && hasSaved && "Nothing yet. Try the whole name, in Japanese or English."}
    </p>
  );
}

function Covers({ tiles, isUp, isFull, onTap }: WallProps & { tiles: Tile[] }) {
  return (
    <ul>
      {tiles.map((tile) => {
        const isOn = isUp(tile.show);
        return (
          <li key={tile.show.name}>
            <button type="button" aria-pressed={isOn} aria-disabled={(isFull && !isOn) || undefined} onClick={(event) => onTap(tile, event.currentTarget)}>
              <span className="art"><Poster show={tile.show} /></span>
              <span className="name">{tile.show.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
