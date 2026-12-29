import "./categories.css";
import { useEffect, useId, useRef, useState } from "react";
import type { CategoryId } from "../../lib/catalog";
import { calm } from "../board/calm";

const BUTTON = "site-button min-h-12 shrink-0 cursor-pointer px-5 text-xl font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
export const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
export const DARK = `${BUTTON} bg-paper text-page-dark`;

/** A category, or the page as it opens, with a bit of everything. */
export type Tab = CategoryId | "all";

const GROUPS: { name: string; ids: readonly CategoryId[] }[] = [
  { name: "Main character", ids: ["transforms", "energy"] },
  { name: "Genres", ids: ["shonen", "action", "fantasy", "isekai", "mecha", "swords", "mind-games", "sci-fi", "horror", "sports", "romance", "slice-of-life", "comedy"] },
  { name: "More", ids: ["airing", "popular", "classics"] },
];

const QUICK: readonly CategoryId[] = ["airing", "transforms", "energy", "shonen", "isekai", "mecha"];

interface Props<Id extends string> {
  categories: readonly { id: Id; name: string }[];
  groups?: { name: string; ids: readonly Id[] }[];
  /** Next to the button where there's room. */
  quick?: readonly Id[];
  /** Null during a search. */
  open: Id | "all" | null;
  onOpen: (tab: Id | "all") => void;
}

/** One button that shows every category at once, and a way back to all of them. */
export function Categories<Id extends string = CategoryId>({ categories, groups = GROUPS as unknown as { name: string; ids: readonly Id[] }[], quick = QUICK as unknown as readonly Id[], open, onOpen }: Props<Id>) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const which = useRef<HTMLButtonElement>(null);
  const every = useRef<HTMLDivElement>(null);
  const names = new Map(categories.map((category) => [category.id, category.name]));
  const picked = open && open !== "all" ? open : null;

  useEffect(() => {
    if (!isOpen) return;
    // It opens under the button, which can be low on the screen.
    every.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "instant" : "smooth" });
    const onPointer = ({ target }: PointerEvent) => root.current?.contains(target as Node) || setIsOpen(false);
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setIsOpen(false);
      which.current?.focus({ preventScroll: true });
    };
    addEventListener("pointerdown", onPointer);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("pointerdown", onPointer);
      removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const pick = (tab: Id | "all") => {
    if (isOpen) which.current?.focus({ preventScroll: true });
    setIsOpen(false);
    onOpen(tab);
    // From further down, the new shows start back at the top.
    if (start.current && start.current.getBoundingClientRect().top < 0) start.current.scrollIntoView({ behavior: "instant" });
  };

  const button = (tab: Id | "all", name: string | undefined) => (
    <button type="button" aria-pressed={tab === open} className={tab === open ? DARK : LIGHT} onClick={() => pick(tab)}>{name}</button>
  );

  return (
    <>
      <div ref={start} />
      <div
        ref={root}
        className="categories"
        role="group"
        aria-label="Categories"
        onBlur={({ relatedTarget }) => relatedTarget && !root.current?.contains(relatedTarget) && setIsOpen(false)}
      >
        <div className="bar">
          {button("all", "All")}
          <button
            ref={which}
            type="button"
            className={`which ${picked ? DARK : LIGHT}`}
            aria-expanded={isOpen}
            aria-controls={id}
            aria-label={picked ? `Categories: ${names.get(picked)}` : undefined}
            onClick={() => setIsOpen(!isOpen)}
          >
            {picked ? names.get(picked) : "Categories"}
            <svg aria-hidden="true" width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="4"><path d="M2 2l7 7 7-7" /></svg>
          </button>
          <div className="quick">
            {quick.filter((one) => names.has(one) && one !== picked).map((one) => <span key={one} className="contents">{button(one, names.get(one))}</span>)}
          </div>
        </div>
        {isOpen && (
          <div ref={every} id={id} className="every">
            {groups.map(({ name, ids }) => {
              const here = ids.filter((one) => names.has(one));
              return here.length > 0 && (
                <section key={name} aria-label={name}>
                  <h2>{name}</h2>
                  <ul>{here.map((one) => <li key={one}>{button(one, names.get(one))}</li>)}</ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
