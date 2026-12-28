import "./search.css";
import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Anime, namesOf } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import { searched } from "../../lib/search";
import { byRank } from "../../lib/board";
import { type Show, SHOWS, START } from "../../lib/shows";
import { remember } from "../anime/known";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { useDebounced } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { oneEach } from "../../lib/seasons";
import { isSameShow, showOf } from "../use-seasons";
import { useCollection } from "../collection";
import { Glass } from "./glass";
import { famous, useSavedShows } from "./saved-shows";

/** The most results to show, and how many of someone's own go before everything else. */
const MOST = 16;
const MINE = 5;

/** A show of their own, or an anime they don't have. */
type Found = { show: Show } | { anime: Anime };
const keyOf = (one: Found) => ("show" in one ? one.show.name : one.anime.id);
/** A show of their own as an anime from the catalog. A franchise on the list is many, so it isn't any of them. */
const toAnime = ({ id, cover }: Show): Anime | null =>
  id === null || !cover ? null : famous.get(id) ?? answered.get(id) ?? { id, title: cover.title, cover: cover.large, color: cover.color, year: null, isSequel: false };
/** The title it goes by here, and then what else it's called. */
const allNames = (one: Found) => ("show" in one ? [one.show.label, ...(one.show.id === null ? [] : namesOf(one.show.id))] : [one.anime.title, ...namesOf(one.anime.id)]);

/** Every anime there's been an answer about, so typing one more letter doesn't empty the list. */
const answered = new Map<number, Anime>();

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Where what they pick goes. Shows they've graded can go there too. */
  to?: string;
  /** Called with the anime they pick, instead of opening its page. Without `to`, their own shows still open. */
  onPick?: (anime: Anime) => void;
  /** Called with one of their own shows, instead of opening its page. With this, their best shows are there before anything is typed. */
  onShow?: (show: Show) => void;
  /** What they're looking for, when that isn't just any anime. */
  title?: string;
}

/** Finds any anime by name. Their own shows come with the grade they gave them. */
export function SearchDialog({ isOpen, onClose, to, onPick, onShow, title }: Props) {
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

  /** Best first, then what has no grade yet. */
  const best = useMemo(() => {
    if (!onShow) return [];
    const rank = new Map(byRank(board).map((name, i) => [name, i]));
    const placeOf = ({ name }: Show) => rank.get(name) ?? rank.size;
    return [...shows].sort((a, b) => placeOf(a) - placeOf(b));
  }, [!onShow, shows, board]);
  const startsWithTheirs = !text && best.length > 0;

  useEffect(() => {
    if (!isOpen) return dialog.current?.close();
    setTyped("");
    dialog.current?.showModal();
  }, [isOpen]);

  /** On the watch list and started, at any season. */
  const isWatched = (id: number) => episodeOf(id) !== undefined || (showOf(id)?.seasons.some((season) => episodeOf(season.id) !== undefined) ?? false);

  const results = useMemo(() => {
    for (const one of answer) answered.set(one.id, one);
    const toFound = (anime: Anime): Found => {
      const show = find(anime.id);
      return show ? { show } : { anime };
    };
    // To add one, the shows they already have only come up by name.
    if (!text && to) return [...answer, ...famous.values()].filter((one, i, all) => !isHidden(one) && !find(one.id) && !ranked(one.id) && !isWatched(one.id) && all.findIndex((other) => isSameShow(other.id, one.id)) === i).map(toFound).slice(0, MOST);
    if (!text) return oneEach(answer.filter((one) => find(one.id) || !isHidden(one)), showOf, "earliest").map(toFound).slice(0, MOST);
    // The famous ones show at once. What the catalog adds goes under the ones that fit as well, most popular first.
    const found = [
      ...searched(shows.filter((show) => !to || toAnime(show)).map((show) => ({ show })), text, allNames).slice(0, MINE),
      ...[...famous.values()].map(toFound),
      ...(asked === text ? answer.map(toFound) : []),
      ...[...answered.values()].map(toFound),
    ];
    const fits = searched([...new Map(found.map((one) => [keyOf(one), one])).values()], text, allNames);
    // A show is there once, at the first season that fits, or at their own when they have one. A franchise is by itself.
    const isOwn = (id: number) => fits.some((one) => "show" in one && one.show.id !== null && isSameShow(one.show.id, id));
    const withIds = fits.map((one, i) => ({ one, id: ("show" in one ? one.show.id : one.anime.id) ?? -1 - i }));
    return oneEach(withIds.filter(({ one, id }) => "show" in one || !isOwn(id)), showOf, "earliest").map(({ one }) => one).slice(0, MOST);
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

  const found = startsWithTheirs ? best.map((show): Found => ({ show })) : results;
  const markOf = ({ name }: Show): Grade | "four" | undefined => (board.four.includes(name) ? "four" : board.grades[name]);

  return createPortal(
    <dialog
      ref={dialog}
      closedby="any"
      className="search"
      aria-label={title ?? (to ? `Add a show to ${to}` : "Search anime")}
      onKeyDown={onKeyDown}
      onClose={onClose}
    >
      {title && <p className="to">{title}</p>}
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
        {!text && <h2>{startsWithTheirs ? "Your shows" : "Popular"}</h2>}
        <ul ref={list} data-typed={text !== "" || undefined}>
          {found.map((one) => {
            if ("anime" in one) {
              const { anime } = one;
              const href = `/anime?id=${anime.id}`;
              const about = { label: anime.title, cover: { large: anime.cover, extraLarge: anime.cover, color: anime.color }, line: anime.year, mark: statusOf(anime.id) === "hidden" ? <span className="mark-none">Hidden</span> : to && isWatched(anime.id) && <span className="mark-none">On your list</span> };
              return (
                <li key={anime.id}>
                  {onPick
                    ? <button type="button" onClick={() => { onPick(anime); close(); }}><Result {...about} /></button>
                    : <Link href={href} onClick={() => { remember(anime, href); leave(href); }}><Result {...about} /></Link>}
                </li>
              );
            }
            const { show } = one;
            const mark = markOf(show);
            const own = to && onPick ? toAnime(show) : null;
            const about = { label: show.label, cover: show.cover, line: show.isFranchise ? "Franchise" : null, mark: <Mark mark={mark} /> };
            return (
              <li key={show.name}>
                {onShow
                  ? <button type="button" onClick={() => { onShow(show); close(); }}><Result {...about} /></button>
                  : own && onPick
                  ? <button type="button" onClick={() => { onPick(own); close(); }}><Result {...about} label={own.title} line={own.year} /></button>
                  : <Link href={show.href} onClick={() => leave(show.href)}><Result {...about} /></Link>}
              </li>
            );
          })}
        </ul>
        <p role="status">
          {text && (!isAnswered || !hasSaved) && results.length < 4 && "Looking…"}
          {text && isAnswered && status === "error" && "The catalog didn’t answer. Check your connection."}
          {text && isAnswered && hasSaved > 0 && status === "ready" && results.length === 0 && "Nothing yet. Try the whole name, in Japanese or English."}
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
