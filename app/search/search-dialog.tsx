import "./search.css";
import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Anime, SavedCategory } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import { exactFirst, matches } from "../../lib/search";
import { type Show, SHOWS, START } from "../../lib/shows";
import { remember } from "../anime/known";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { useDebounced } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { useCollection } from "../collection";
import { Glass } from "./glass";

/** The most results to show, and how many of someone's own go before everything else. */
const MOST = 16;
const MINE = 5;

/** A show of their own, or an anime they don't have. */
type Found = { show: Show } | { anime: Anime };
const keyOf = (one: Found) => ("show" in one ? one.show.name : one.anime.id);
/** A show of their own as an anime from the catalog. A franchise on the list is many, so it isn't any of them. */
const toAnime = ({ id, cover }: Show): Anime | null =>
  id === null || !cover ? null : famous.get(id) ?? answered.get(id) ?? { id, title: cover.title, cover: cover.large, color: cover.color, year: null, isSequel: false };
const titleOf = (one: Found) => ("show" in one ? one.show.label : one.anime.title);

/** The best known shows, which come with the site. */
const famous = new Map<number, Anime>();
/** Every anime there's been an answer about, so typing one more letter doesn't empty the list. */
const answered = new Map<number, Anime>();

/** Loads the shows that come with the site, and says when they're in. */
function useSavedShows(): boolean {
  const [isIn, setIsIn] = useState(false);
  useEffect(() => {
    void import("../../data/catalog.json").then(({ default: categories }) => {
      for (const { anime } of Object.values(categories) as SavedCategory[]) {
        for (const one of anime) famous.set(one.id, one);
      }
      setIsIn(true);
    });
  }, []);
  return isIn;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Where what they pick goes. Shows they've graded can go there too. */
  to?: string;
  /** Called with the anime they pick, instead of opening its page. Without `to`, their own shows still open. */
  onPick?: (anime: Anime) => void;
}

/** Finds any anime by name. Their own shows come with the grade they gave them. */
export function SearchDialog({ isOpen, onClose, to, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [typed, setTyped] = useState("");
  const text = typed.trim();
  const asked = useDebounced(text, 300);
  const { shows, board, find, ranked, episodeOf, hidden, isHidden, statusOf } = useCollection(SHOWS, START);
  const hasSaved = useSavedShows();
  // Nothing typed asks for the most popular ones, which come with the site.
  const { anime: answer, status } = useCatalog(asked ? { search: asked } : { category: "popular" });
  const isAnswered = asked === text && status !== "loading";

  useEffect(() => {
    if (!isOpen) return dialog.current?.close();
    setTyped("");
    dialog.current?.showModal();
  }, [isOpen]);

  const results = useMemo(() => {
    for (const one of answer) answered.set(one.id, one);
    const toFound = (anime: Anime): Found => {
      const show = find(anime.id);
      return show ? { show } : { anime };
    };
    // To add one, the shows they already have only come up by name.
    if (!text && to) return [...answer, ...famous.values()].filter((one, i, all) => !isHidden(one) && !find(one.id) && !ranked(one.id) && episodeOf(one.id) === undefined && all.findIndex(({ id }) => id === one.id) === i).map(toFound).slice(0, MOST);
    if (!text) return answer.filter((one) => find(one.id) || !isHidden(one)).map(toFound).slice(0, MOST);
    const named = (known: Map<number, Anime>) => [...known.values()].filter(({ title }) => matches(title, text)).map(toFound);
    // The famous ones show at once and stay in place. What the catalog adds goes under them, most popular first.
    const found = [
      ...shows.filter((show) => matches(show.label, text) && (!to || toAnime(show))).slice(0, MINE).map((show) => ({ show })),
      ...named(famous),
      ...(asked === text ? answer.map(toFound) : []),
      ...named(answered),
    ];
    return exactFirst([...new Map(found.map((one) => [keyOf(one), one])).values()], text, titleOf).slice(0, MOST);
  }, [text, asked, answer, shows, board, hidden.length, to, isOpen, hasSaved]);

  const close = () => dialog.current?.close();
  /** Another page cuts this away along with the old one. Only a link within the page has to close it. */
  const leave = (href: string) => {
    if (new URL(href, location.href).pathname === location.pathname) close();
  };

  // The arrow keys walk through the results, and typing always goes to the box.
  const onKeyDown = (event: KeyboardEvent) => {
    const box = dialog.current?.querySelector("input");
    if (event.key === "Escape") {
      event.preventDefault(); // The browser would only empty the box.
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const stops = [box, ...(list.current?.querySelectorAll<HTMLElement>("a, button") ?? [])];
      const next = stops[stops.indexOf(document.activeElement as HTMLInputElement) + (event.key === "ArrowDown" ? 1 : -1)];
      event.preventDefault();
      next?.focus();
    } else if ((event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey) || event.key === "Backspace") {
      box?.focus();
    }
  };

  const markOf = ({ name }: Show): Grade | "four" | undefined => (board.four.includes(name) ? "four" : board.grades[name]);

  return createPortal(
    <dialog
      ref={dialog}
      closedby="any"
      className="search"
      aria-label={to ? `Add a show to ${to}` : "Search anime"}
      onKeyDown={onKeyDown}
      onClose={onClose}
    >
      {to && <p className="to">Add to {to}</p>}
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          list.current?.querySelector<HTMLElement>("a, button")?.click();
        }}
      >
        <Glass />
        <input type="search" autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Name of the anime" placeholder="Search any anime" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
        <button type="button" onClick={close} aria-label="Close"><span aria-hidden="true">✕</span></button>
      </form>

      <div className="found">
        {!text && <h2>Popular</h2>}
        <ul ref={list} data-typed={text !== "" || undefined}>
          {results.map((one) => {
            if ("anime" in one) {
              const { anime } = one;
              const href = `/anime?id=${anime.id}`;
              const about = { label: anime.title, cover: { large: anime.cover, extraLarge: anime.cover, color: anime.color }, line: anime.year, mark: statusOf(anime.id) === "hidden" ? <span className="mark-none">Hidden</span> : to && episodeOf(anime.id) !== undefined && <span className="mark-none">On your list</span> };
              return (
                <li key={anime.id}>
                  {onPick
                    ? <button type="button" onClick={() => { onPick(anime); close(); }}><Result {...about} /></button>
                    : <Link href={href} onClick={() => { remember(anime); leave(href); }}><Result {...about} /></Link>}
                </li>
              );
            }
            const { show } = one;
            const mark = markOf(show);
            const own = to && onPick ? toAnime(show) : null;
            const about = { label: show.label, cover: show.cover, line: show.isFranchise ? "Whole franchise" : null, mark: <Mark mark={mark} /> };
            return (
              <li key={show.name}>
                {own && onPick
                  ? <button type="button" onClick={() => { onPick(own); close(); }}><Result {...about} label={own.title} line={own.year} /></button>
                  : <Link href={show.href} onClick={() => leave(show.href)}><Result {...about} /></Link>}
              </li>
            );
          })}
        </ul>
        <p role="status">
          {text && !isAnswered && results.length < 4 && "Looking…"}
          {text && isAnswered && status === "error" && "The catalog didn’t answer. Check your connection."}
          {text && isAnswered && status === "ready" && results.length === 0 && "Nothing by that name. Try the Japanese or English title."}
        </p>
      </div>
    </dialog>,
    document.body,
  );
}

function Result({ label, cover, line, mark }: { label: string; cover: Show["cover"] | { large: string; extraLarge: string; color: string | null }; line: ReactNode; mark?: ReactNode }) {
  return (
    <>
      <span className="art"><Poster show={{ label, cover }} /></span>
      <span className="name"><span>{label}</span>{line && <small>{line}</small>}</span>
      {mark}
    </>
  );
}

function Mark({ mark }: { mark: Grade | "four" | undefined }) {
  if (!mark) return <span className="mark-none">Not graded yet</span>;
  if (mark === "four") return <span className="mark-four">Mt. Rushmore</span>;
  return <span className="mark-grade" style={{ background: COLORS[mark][0], color: COLORS[mark][1] }}><GradeMark grade={mark} /><span className="sr-only">{sayGrade(mark)}</span></span>;
}
