import "./ever.css";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import { EMPTY_SHELF, isManga, showsOf } from "../../lib/shelf";
import type { Show } from "../../lib/shows";
import { readSaved, save, useSaved } from "../saved";
import type { Undoable } from "../undo-bar";
import { calm } from "./calm";
import { TakeOff } from "./cross";
import { Poster } from "./poster";

const setEver = (names: string[]) => {
  const { ever: _, ...shelf } = readSaved().manga ?? EMPTY_SHELF;
  save({ manga: { ...shelf, ...(names.length > 0 && { ever: names }) } });
};

/** The four favorites ever of someone who's into both, if they want them. Many keep the two sides apart, so nothing asks for them: any mix of what's in their anime and their manga rankings. */
export function useEver(anime: Show[], manga: Show[], say: (what: Undoable) => void) {
  const saved = useSaved().manga?.ever;
  const shows = showsOf(saved, [...anime, ...manga]);
  const [isPicking, setIsPicking] = useState(false);
  const names = shows.map(({ name }) => name);

  return {
    shows,
    ask: () => setIsPicking(true),
    takeOff(show: Show, isByKey: boolean) {
      setEver(names.filter((name) => name !== show.name));
      say({ text: `${show.label} is out of your four favorites ever.`, undo: () => setEver(names), isByKey });
    },
    dialog: isPicking && (
      <EverDialog
        anime={anime}
        manga={manga}
        names={names}
        onClose={(before) => {
          setIsPicking(false);
          const now = readSaved().manga?.ever ?? [];
          if (now.join() === before.join()) return;
          const left = SPOTS - now.length;
          // They go on top, and the way to add them is further down.
          if (before.length === 0) requestAnimationFrame(() => document.getElementById("ever")?.scrollIntoView({ block: "center", behavior: calm() ? "instant" : "smooth" }));
          say({ text: left === 0 ? "Your four favorites ever are set!" : left === SPOTS ? "Your four favorites ever are off." : `Saved. ${left} to go.`, undo: () => setEver(before) });
        }}
      />
    ),
  };
}

export type Ever = ReturnType<typeof useEver>;

const Kind = ({ show }: { show: Show }) => <span className="kind">{isManga(show.name) ? "Manga" : "Anime"}</span>;
const inkOf = (show: Show) => (isManga(show.name) ? "ink" : undefined);

/** On the rankings, above the two Mt. Rushmores, once they've picked one. */
export function EverFour({ shows, ask, takeOff }: Ever) {
  return (
    <section className="four" aria-labelledby="ever">
      <div className="top-line"><h2 id="ever">Your four favorites ever</h2></div>
      <ol>
        {shows.map((show) => (
          <li key={show.name} className={inkOf(show)}>
            <Link href={show.href} draggable={false}>
              <span className="art"><Poster show={show} big /></span>
              <div className="plate"><h3>{show.label}</h3></div>
            </Link>
            <Kind show={show} />
            <TakeOff label={`Take ${show.label} out of your four favorites ever`} says="Take it off" onClick={(isByKey) => takeOff(show, isByKey)} />
          </li>
        ))}
        {Array.from({ length: SPOTS - shows.length }, (_, i) => (
          <li key={`spot ${i}`} className="spot" data-next={i === 0 || undefined}>
            <button type="button" className="art" aria-label={`Pick number ${shows.length + i + 1}`} onClick={ask}><span>{i === 0 ? "+" : shows.length + i + 1}</span></button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** On their own profile, once they've picked one. */
export function MyEverFour({ shows, ask }: Ever) {
  const left = SPOTS - shows.length;
  return (
    <section aria-labelledby="ever">
      <h2 id="ever">Four favorites ever</h2>
      <ul className="covers best">
        {shows.map((show) => (
          <li key={show.name} className={inkOf(show)}>
            <Link href={show.href}>
              <span className="art"><Poster show={show} big /></span>
              <span className="name">{show.label}</span>
            </Link>
            <Kind show={show} />
          </li>
        ))}
      </ul>
      <p className="pick">{left > 0 ? <button type="button" className="quiet" onClick={ask}>Pick {left} more, or take them off</button> : <button type="button" className="quiet" onClick={ask}>Change them</button>}</p>
    </section>
  );
}

/** Everything they've ranked, to tap. Each tap is saved right away. */
function EverDialog({ anime, manga, names, onClose }: { anime: Show[]; manga: Show[]; names: string[]; onClose: (before: string[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [before] = useState(names);
  const [typed, setTyped] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    // It would be the search box, and a phone opens its keyboard over the covers then.
    title.current?.focus();
  }, []);
  const isFull = names.length >= SPOTS;
  const text = typed.trim().toLowerCase();

  const toggle = ({ name }: Show) => setEver(names.includes(name) ? names.filter((one) => one !== name) : [...names, name]);
  const list = (title: string, shows: Show[], more: ReactNode) => {
    const found = shows.filter(({ label }) => label.toLowerCase().includes(text));
    return (
      <section>
        <h3>{title}</h3>
        {shows.length === 0 ? more : found.length === 0 ? <p>None of these match.</p> : (
          <ul className="covers">
            {found.map((show) => {
              const isPicked = names.includes(show.name);
              return (
                <li key={show.name}>
                  <button type="button" aria-pressed={isPicked} disabled={isFull && !isPicked} onClick={() => toggle(show)}>
                    <span className="art"><Poster show={show} /></span>
                    <span className="name">{show.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };

  return (
    <dialog ref={dialog} closedby="any" className="swap ever-picker" aria-labelledby="pick-ever" onClose={() => onClose(before)}>
      <h2 ref={title} id="pick-ever" tabIndex={-1}>Your four favorites ever</h2>
      <p>Tap four, from your anime and your manga.</p>
      <input type="search" aria-label="Find one of yours" placeholder="Find one of yours" value={typed} onChange={(event) => setTyped(event.target.value)} />
      {list("Anime", anime, <p><Link href="/discover?mark=seen">Mark anime you’ve seen</Link> to pick from them here.</p>)}
      {list("Manga", manga, <p><Link href="/manga/discover">Mark manga you’ve read</Link> to pick from them here.</p>)}
      <div className="actions">
        <button type="button" className="go" onClick={() => dialog.current?.close()}>Done</button>
        {names.length > 0 && <button type="button" onClick={() => { setEver([]); dialog.current?.close(); }}>Take them all off</button>}
        <span role="status">{names.length} of {SPOTS} picked{isFull && ". Tap one again to swap it."}</span>
      </div>
    </dialog>
  );
}
