import "./categories.css";
import { useEffect, useId, useRef, useState } from "react";
import type { CategoryId } from "../../lib/catalog";
import { sayCategories, toggleCategory } from "../../lib/pick-categories";
import { calm } from "../board/calm";
import { SIDES, useSide } from "../side";

const BUTTON = "site-button min-h-12 shrink-0 cursor-pointer px-5 text-xl font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
export const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
export const DARK = `${BUTTON} bg-paper text-page-dark`;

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
  /** Lists of which only one can be picked. */
  oneOf?: readonly (readonly Id[])[];
  /** What's shown is in all of these. Null during a search. */
  picked: readonly Id[] | null;
  onPick: (picked: Id[]) => void;
}

/** One button that shows every category at once, to pick as many as someone wants, and a way back to all of them. */
export function Categories<Id extends string = CategoryId>({ categories, groups = GROUPS as unknown as { name: string; ids: readonly Id[] }[], quick = QUICK as unknown as readonly Id[], oneOf, picked, onPick }: Props<Id>) {
  const { many } = SIDES[useSide()];
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const which = useRef<HTMLButtonElement>(null);
  const every = useRef<HTMLDivElement>(null);
  const names = new Map(categories.map((category) => [category.id, category.name]));
  const on = picked ?? [];
  const says = sayCategories(on, categories);
  /** The ones without a button in the bar yet. They come first, so the other buttons don't move while someone presses those. */
  const others = on.filter((one) => !quick.includes(one));

  const close = () => {
    setIsOpen(false);
    which.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!isOpen) return;
    // It opens under the button, which can be low on the screen.
    every.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "instant" : "smooth" });
    const onPointer = ({ target }: PointerEvent) => root.current?.contains(target as Node) || setIsOpen(false);
    const onKey = ({ key }: KeyboardEvent) => key === "Escape" && close();
    addEventListener("pointerdown", onPointer);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("pointerdown", onPointer);
      removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const pick = (next: Id[]) => {
    onPick(next);
    // From further down, the new shows start back at the top.
    if (start.current && start.current.getBoundingClientRect().top < 0) start.current.scrollIntoView({ behavior: "instant" });
  };

  const button = (one: Id) => (
    <button key={one} type="button" aria-pressed={on.includes(one)} className={on.includes(one) ? DARK : LIGHT} onClick={() => pick(toggleCategory(on, one, oneOf))}>{names.get(one)}</button>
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
          <button type="button" aria-pressed={picked?.length === 0} className={picked?.length === 0 ? DARK : LIGHT} onClick={() => { setIsOpen(false); pick([]); }}>All</button>
          <button
            ref={which}
            type="button"
            className={`which ${on.length > 0 ? DARK : LIGHT}`}
            aria-expanded={isOpen}
            aria-controls={id}
            aria-label={on.length > 0 ? `Categories: ${says}` : undefined}
            onClick={() => setIsOpen(!isOpen)}
          >
            {/* Where there's no room for a button for each, this one names them. */}
            <span className="names">{says || "Categories"}</span>
            <span className="count">Categories{on.length > 0 && ` (${on.length})`}</span>
            <svg aria-hidden="true" width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="4"><path d="M2 2l7 7 7-7" /></svg>
          </button>
          <div className="quick">{[...others, ...quick].filter((one) => names.has(one)).map(button)}</div>
        </div>
        {isOpen && (
          <div ref={every} id={id} className="every">
            {groups.map(({ name, ids }) => {
              const here = ids.filter((one) => names.has(one));
              return here.length > 0 && (
                <section key={name} aria-label={name}>
                  <h2>{name}</h2>
                  <div>{here.map(button)}</div>
                </section>
              );
            })}
            <div className="end">
              <button type="button" className={DARK} onClick={close}>Done</button>
              {on.length > 0 && <button type="button" className={LIGHT} onClick={() => pick([])}>Clear</button>}
              <p role="status">{on.length > 1 && `Only ${many} that are ${on.length === 2 ? "both" : `all ${on.length}`}`}</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
