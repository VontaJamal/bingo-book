import "./wall.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { byRank, SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { searched } from "../../lib/search";
import { oneEach } from "../../lib/seasons";
import { toMangaShow } from "../../lib/shelf";
import { type Show, toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { findWhole } from "../board/find-franchise";
import { Poster } from "../board/poster";
import { useDebounced } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { standOnceFound, type useCollection } from "../collection";
import { flyFrom } from "../landing/fly";
import { findByName, useSavedShows } from "../search/saved-shows";
import { isSameShow, showOf } from "../use-seasons";

/** Nobody waits for the franchise of what they picked, so it can take its time. */
const PATIENCE_MS = 30_000;
/** More loads this long before someone gets to the end. */
const AHEAD = "900px";
const MOST_FOUND = 40;
/** What to do, by how many are picked. */
export const TO_GO = ["Tap a cover to put it up.", "One down. Three to go.", "Halfway there. Two to go.", "Last one. Make it count.", "That’s all four."];

type Collection = ReturnType<typeof useCollection>;

/** A cover on the wall. `anime` is for a show that may not be on their list yet. */
export interface Tile {
  show: Show;
  anime: Anime | null;
}

/** Everything they have: the best ones first, then what has no grade yet, and then their watch list. */
export function tilesOf({ shows, board, watchList }: Pick<Collection, "shows" | "board" | "watchList">): Tile[] {
  const rank = new Map(byRank(board).map((name, i) => [name, i]));
  const placeOf = ({ name }: Show) => rank.get(name) ?? rank.size;
  const mine = [...shows].sort((a, b) => placeOf(a) - placeOf(b)).map((show) => ({ show, anime: null }));
  const wanted = watchList.filter(({ id }) => !shows.some((show) => show.id === id)).map((anime) => ({ show: toShow(anime), anime }));
  return [...mine, ...wanted];
}

interface Options extends Pick<Collection, "shows" | "board" | "place"> {
  /** Puts one up. What it returns takes it down again. */
  putUp: (tile: Tile) => () => void;
  /** A manga goes up by itself, and an anime for its whole franchise. */
  isManga?: boolean;
  onUp?: (show: Show) => void;
  /** Takes one down that was up before this opened. Without it, that one goes to S. */
  drop?: (name: string) => void;
}

/** Putting up the four from a wall. A tap puts a show up, and another one takes it down. `spots` is where they fly to. */
export function useWall({ shows, board, place, putUp, isManga = false, onUp, drop }: Options) {
  const spots = useRef<HTMLOListElement>(null);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState("");
  /** What takes down a show that went up from here, by its name. */
  const ways = useRef(new Map<string, () => void>());
  /** Where the last cover was tapped, so that it can fly from there. */
  const from = useRef<{ name: string; box: DOMRect } | null>(null);
  const four = board.four.flatMap((name) => shows.find((show) => show.name === name) ?? []);
  const isFull = board.four.length >= SPOTS;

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
    else if (drop) drop(name);
    else place(name, { grade: "S" });
    setSaid(way || drop ? `${label} is off your Mt. Rushmore.` : `${label} is off your Mt. Rushmore and in S now.`);
  };

  const onTap = (tile: Tile, element: Element) => {
    const { show } = tile;
    const up = four.find(({ name }) => name === show.name);
    if (up) return takeDown(up);
    if (isFull) return setSaid("Take one off to swap it.");
    from.current = { name: show.name, box: element.getBoundingClientRect() };
    ways.current.set(show.name, putUp(tile));
    setTyped(""); // Back to the wall, for the next one.
    setSaid(`${show.label} is on your Mt. Rushmore.`);
    onUp?.(show);
    if (!isManga) void findWhole(show, PATIENCE_MS).then((as) => as && standOnceFound(show.name, as));
  };

  return { spots, typed, setTyped, said, four, isFull, takeDown, wall: { isUp: ({ name }: Show) => board.four.includes(name), isFull, onTap } };
}

interface RackProps extends WallProps, From, Pick<Collection, "isHidden"> {
  typed: string;
}

/** The covers themselves: theirs, then every anime there is. They never move while someone picks, and wait where they were while someone searches. */
export function Rack({ typed, theirs, find, isHidden, ...wall }: RackProps) {
  const search = useDebounced(typed.trim(), 300);
  useSavedShows(); // So they're in by the time someone searches.
  return (
    <>
      <div className="rack" hidden={!!search}>
        {theirs.length > 0 && <h3>Yours</h3>}
        {theirs.length > 0 && <Covers tiles={theirs} {...wall} />}
        <Popular theirs={theirs} find={find} isHidden={isHidden} hasTitle={theirs.length > 0} {...wall} />
      </div>
      {search && <div className="rack"><Found key={search} search={search} theirs={theirs} find={find} {...wall} /></div>}
    </>
  );
}

/** The same with every manga there is. */
export function MangaRack({ typed, ...wall }: WallProps & { typed: string }) {
  const search = useDebounced(typed.trim(), 300);
  return (
    <>
      <div className="rack" hidden={!!search}><Mangas {...wall} /></div>
      {search && <div className="rack"><Mangas key={search} search={search} {...wall} /></div>}
    </>
  );
}

function Mangas({ search, ...wall }: WallProps & { search?: string }) {
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { manga: "search", text: search } : { manga: "popular" });
  const end = useMore(anime.length, status === "ready" && hasMore, loadMore);
  return (
    <>
      <Covers tiles={anime.map((one) => ({ show: toMangaShow(one), anime: one }))} {...wall} />
      <div ref={end} />
      <p role="status">
        {status === "loading" && anime.length === 0 && "Looking…"}
        {status === "ready" && anime.length === 0 && "Nothing yet. Try the whole name, in Japanese or English."}
        {status === "error" && <>The manga didn’t load. <button type="button" className="quiet" onClick={loadMore}>Try again</button></>}
      </p>
    </>
  );
}

/** Loads more when this element, at the end of a rack, is close. */
function useMore(length: number, hasMore: boolean, loadMore: () => void) {
  const end = useRef<HTMLDivElement>(null);
  const more = useRef(loadMore);
  useEffect(() => void (more.current = loadMore));

  // A new one for each page, because one that's still close to the end has nothing new to say.
  useEffect(() => {
    if (!hasMore || !end.current) return;
    const near = new IntersectionObserver((entries) => { if (entries.some(({ isIntersecting }) => isIntersecting)) more.current(); }, { root: end.current.parentElement, rootMargin: `0px 0px ${AHEAD}` });
    near.observe(end.current);
    return () => near.disconnect();
  }, [hasMore, length]);
  return end;
}

interface WallProps {
  isUp: (show: Show) => boolean;
  isFull: boolean;
  onTap: (tile: Tile, element: Element) => void;
}
type From = { theirs: Tile[] } & Pick<Collection, "find">;

const toTile = (find: From["find"]) => (anime: Anime): Tile => ({ show: find(anime.id) ?? toShow(anime), anime });

/** Every anime there is, most popular first, for as long as someone scrolls. */
function Popular({ theirs, find, isHidden, hasTitle, ...wall }: WallProps & From & Pick<Collection, "isHidden"> & { hasTitle: boolean }) {
  const { anime, status, hasMore, loadMore } = useCatalog({ category: "popular" });
  const end = useMore(anime.length, status === "ready" && hasMore, loadMore);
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
