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

/** The most results to show: from someone's own list, and from everything else. */
const MINE = 5;
const OTHERS = 12;

/** Every anime there's been an answer about, so typing one more letter doesn't empty the list. */
const loaded = new Map<number, Anime>();

/** Starts that off with the shows that come with the site, and says when they're in. */
function useSavedShows(): boolean {
  const [isIn, setIsIn] = useState(false);
  useEffect(() => {
    void import("../../data/catalog.json").then(({ default: categories }) => {
      for (const { anime } of Object.values(categories) as SavedCategory[]) {
        for (const one of anime) loaded.set(one.id, one);
      }
      setIsIn(true);
    });
  }, []);
  return isIn;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Gives a show this grade instead of opening its page. */
  grade?: Grade;
  /** Where what they pick goes, when that isn't a grade. */
  to?: string;
  /** Called with an anime that isn't on the list yet, or with a show that is but has no grade. */
  onPick?: (picked: { anime: Anime } | { show: Show }) => void;
}

/** Finds any anime by name. Their own shows come first, with the grade they gave them. */
export function SearchDialog({ isOpen, onClose, grade, to, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [typed, setTyped] = useState("");
  const text = typed.trim();
  const asked = useDebounced(text, 300);
  const { shows, board, find, ranked } = useCollection(SHOWS, START);
  const hasSaved = useSavedShows();
  // Nothing typed asks for the most popular ones, which come with the site.
  const { anime: answer, status } = useCatalog(asked ? { search: asked } : { category: "popular" });
  const isAnswered = asked === text && status !== "loading";

  useEffect(() => {
    if (!isOpen) return dialog.current?.close();
    setTyped("");
    dialog.current?.showModal();
  }, [isOpen]);

  const { mine, others } = useMemo(() => {
    for (const one of answer) loaded.set(one.id, one);
    if (!text) return { mine: [], others: answer.filter(({ id }) => !(grade && ranked(id))).slice(0, OTHERS) };
    // The catalog knows titles in every language and which show is the most popular, so its answer goes first.
    const names = [...loaded.values()].filter(({ title }) => matches(title, text));
    const found = new Map([...(asked === text ? answer : []), ...names].map((one) => [one.id, one]));
    const own = ({ id }: Anime) => find(id) ?? (grade && ranked(id));
    const mine = new Set([...shows.filter(({ label }) => matches(label, text)), ...[...found.values()].flatMap((one) => own(one) ?? [])]);
    return {
      mine: exactFirst([...mine], text, ({ label }) => label).slice(0, MINE),
      others: exactFirst([...found.values()].filter((one) => !own(one)), text, ({ title }) => title).slice(0, OTHERS),
    };
  }, [text, asked, answer, shows, board, hasSaved]);

  const close = () => dialog.current?.close();
  /** Another page cuts this away along with the old one. Only a link within the page has to close it. */
  const leave = (href: string) => {
    if (new URL(href, location.href).pathname === location.pathname) close();
  };
  const pick = (picked: { anime: Anime } | { show: Show }) => {
    onPick?.(picked);
    close();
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
  const total = mine.length + others.length;

  return createPortal(
    <dialog
      ref={dialog}
      closedby="any"
      className="search"
      aria-label={grade ? `Add a show to ${sayGrade(grade)}` : to ? `Add a show to ${to}` : "Search anime"}
      onKeyDown={onKeyDown}
      onClose={onClose}
    >
      {grade && <p className="to">Add to <strong style={{ background: COLORS[grade][0], color: COLORS[grade][1] }}><GradeMark grade={grade} /></strong></p>}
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
          {mine.map((show) => {
            const mark = markOf(show);
            const about = { label: show.label, cover: show.cover, line: show.isFranchise ? "Whole franchise" : null, mark: <Mark mark={mark} /> };
            return (
              <li key={show.name}>
                {grade && onPick && !mark
                  ? <button type="button" onClick={() => pick({ show })}><Result {...about} /></button>
                  : <Link href={show.href} onClick={() => leave(show.href)}><Result {...about} /></Link>}
              </li>
            );
          })}
          {others.map((anime) => {
            const href = `/anime?id=${anime.id}`;
            const about = { label: anime.title, cover: { large: anime.cover, extraLarge: anime.cover, color: anime.color }, line: anime.year };
            return (
              <li key={anime.id}>
                {onPick
                  ? <button type="button" onClick={() => pick({ anime })}><Result {...about} /></button>
                  : <Link href={href} onClick={() => { remember(anime); leave(href); }}><Result {...about} /></Link>}
              </li>
            );
          })}
        </ul>
        <p role="status">
          {text && !isAnswered && total < 4 && "Looking…"}
          {text && isAnswered && status === "error" && "The catalog didn’t answer. Check your connection."}
          {text && isAnswered && status === "ready" && total === 0 && "Nothing by that name. Try the Japanese or English title."}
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
