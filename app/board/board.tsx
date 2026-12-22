"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Board, changesSince, type Drop, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import type { Show } from "../../lib/shows";
import { useAccount } from "../account";
import { useCollection } from "../collection";
import { justGraded, setJustGraded } from "../grade/just-graded";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { calm } from "./calm";
import { GradeMark, print, sayGrade } from "./grade-mark";
import { Poster } from "./poster";
import { RushmoreDialog } from "./rushmore-dialog";
import { useDrag } from "./use-drag";

/** How many panels fit side by side, so that each line can be its own strip. */
function useColumns() {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(8);
  // Before the first paint, because the rows get taller with fewer columns and the page may be about to scroll to one.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      setColumns(width < 720 ? 3 : Math.max(4, Math.min(9, Math.floor((width - 200) / 145))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, columns };
}

const chunk = <T,>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** A link to #changes opens the list, because a browser only scrolls to it. */
const openWhenAsked = (element: HTMLDetailsElement | null) => {
  if (!element || location.hash !== "#changes" || element.dataset.asked) return;
  element.dataset.asked = "yes";
  element.open = true;
  requestAnimationFrame(() => element.scrollIntoView({ block: "center" }));
};

export function BoardPage(props: { listed: Show[]; start: Board }) {
  const { shows, board, start, ungraded, place, undo } = useCollection(props.listed, props.start);
  const isOut = useAccount().status === "out";
  const byName = new Map(shows.map((show) => [show.name, show]));
  const [asking, setAsking] = useState<{ show: Show; spot: number } | null>(null);
  /** Shows from a grading run that just ended. They're marked until someone leaves the page. */
  const [fresh] = useState(justGraded);
  const [last, setLast] = useState<Undoable | null>(
    fresh.length > 0 ? { text: `${fresh.length === 1 ? "1 show is" : `${fresh.length} shows are`} in your rankings now, marked in yellow.` } : null,
  );
  const moved = useRef("");
  const arrived = useRef(false);
  const { ref: root, columns } = useColumns();
  const { drag, area } = useDrag((name, to) => {
    const show = byName.get(name);
    // Going up on Mt. Rushmore is a big deal, so a drop there asks first.
    if (show && "four" in to && !board.four.includes(name)) return setAsking({ show, spot: to.four });
    drop(name, to);
  });

  const drop = (name: string, to: Drop) => {
    const label = byName.get(name)?.label;
    const from = board.grades[name];
    moved.current = name;
    place(name, to);
    if ("four" in to) {
      if (board.four[to.four] !== name) setLast({ text: `${label} moved on Mt. Rushmore.`, undo: () => undo(board) });
    } else if (from !== to.grade && !board.four.includes(name)) {
      setLast({ text: from ? `${label} went from ${print(from)} to ${print(to.grade)}.` : `${label} got ${print(to.grade)}.`, undo: () => undo(board) });
    }
  };

  const find = (names: string[]) => names.flatMap((name) => byName.get(name) ?? []);
  const lifted = (show: Show) => drag?.name === show.name || undefined;
  const dragged = drag && byName.get(drag.name);
  const changes = changesSince(start, board);

  useEffect(() => {
    if (calm() || !root.current) return;
    animate(root.current.querySelectorAll(".four .poster"), {
      scale: [1.25, 1], opacity: [0, 1], delay: stagger(110), duration: 700, ease: "outExpo",
    });
  }, [root]);

  useEffect(() => {
    const show = moved.current && root.current?.querySelector(`[data-show="${CSS.escape(moved.current)}"]`);
    moved.current = "";
    if (show && !calm()) animate(show, { scale: [1.4, 1], duration: 450, ease: "outExpo" });
  }, [board, root]);

  useEffect(() => () => setJustGraded([]), []);

  // Arriving from a show that was just graded: go to it and point it out. After grading several, the page stays at the top.
  useEffect(() => {
    const name = decodeURIComponent(location.hash.slice(1));
    if (!name || arrived.current) return;
    const show = root.current?.querySelector(`[data-show="${CSS.escape(name)}"], .new[id="${CSS.escape(name)}"]`);
    if (!show) return;
    arrived.current = true;
    requestAnimationFrame(() => {
      show.scrollIntoView({ block: "center" });
      if (!calm()) animate(show, { scale: [1.15, 1], duration: 700, delay: 150, ease: "outExpo" });
    });
  }, [shows, root]);

  const strips = (row: Show[]) => (
    <div className="strips">
      {chunk(row, columns).map((line) => (
        <ul key={line[0]?.name}>
          {line.map((show) => (
            <li key={show.name} data-show={show.name} data-lifted={lifted(show)} data-fresh={fresh.includes(show.name) || undefined}>
              <Link href={show.href} draggable={false}>
                <span className="art"><Poster show={show} /></span>
                <span className="name">{show.label}</span>
              </Link>
            </li>
          ))}
          {Array.from({ length: columns - line.length }, (_, i) => <li key={i} className="gap" aria-hidden="true" />)}
        </ul>
      ))}
    </div>
  );

  return (
    <div ref={root} className={`manga board ${drag ? "dragging" : ""}`} {...area}>
      <SiteNav />
      <main>
        <section className="four" aria-labelledby="four">
          <h1 id="four">Mt. Rushmore</h1>
          <ol>
            {find(board.four).map((show, i) => (
              <li key={show.name} data-show={show.name} data-cover={show.cover?.id} data-drop={`four:${i}`} data-lifted={lifted(show)} data-over={drag?.over === `four:${i}` || undefined}>
                <Link href={show.href} draggable={false}>
                  <span className="art"><Poster show={show} big /></span>
                  <div className="plate">
                    <h2>{show.label}</h2>
                    {show.isFranchise && <p>Whole franchise</p>}
                  </div>
                </Link>
              </li>
            ))}
            {Array.from({ length: 4 - board.four.length }, (_, i) => board.four.length + i).map((spot) => (
              <li key={spot} className="empty" data-drop={`four:${spot}`} data-over={drag?.over === `four:${spot}` || undefined}>
                <span className="art"><span className="poster" /></span>
              </li>
            ))}
          </ol>
          {isOut && (
            <div className="signed-out" data-over-frames={board.four.length === 0 || undefined}>
              <h2>You’re not signed in</h2>
              <p>Sign in to see your own rankings. Anything you grade before that joins them.</p>
              <Link href="/sign-in" className="go">Sign in</Link>
            </div>
          )}
          {board.four.length < 4 && (
            <p className="start">
              {shows.length === 0
                ? <><Link href="/pick" className="go">Add shows you’ve seen</Link> Then grade them, and put your best four up here.</>
                : "Drag a show up here, or open it and put it on Mt. Rushmore."}
            </p>
          )}
        </section>

        <div className="rows">
          {ungraded.length > 0 && (
            <section className="row new" id="new" aria-labelledby="not-graded">
              <h2 id="not-graded">Not graded yet</h2>
              <div>
                <Link href="/grade" className="go">Grade these</Link>
                {strips(ungraded)}
              </div>
            </section>
          )}
          {toRows(board).filter((row) => row.names.length > 0 || drag).map(({ grade, names }) => (
            <section
              key={grade}
              className="row"
              data-grade={grade}
              data-drop={grade}
              data-over={drag?.over === grade || undefined}
              style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}
            >
              <h2 aria-label={sayGrade(grade)}><GradeMark grade={grade} /></h2>
              {strips(find(names))}
            </section>
          ))}
        </div>

        {changes.length > 0 && (
          <details className="changes" id="changes" ref={openWhenAsked}>
            <summary>Grades you’ve changed</summary>
            <ul>
              {changes.map(({ name, from, to }) => (
                <li key={name}>
                  <ShowLink show={byName.get(name) ?? { href: "/", label: name, cover: null }} />
                  <span>{from ? `was ${print(from)}` : "was on Mt. Rushmore"}, now {to ? print(to) : "on Mt. Rushmore"}</span>
                  {from && to && <button type="button" className="quiet" onClick={() => drop(name, { grade: from })}>Put it back</button>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>

      <UndoBar last={last} onDone={() => setLast(null)} />

      {drag && dragged && (
        <div className="ghost" aria-hidden="true" style={{ transform: `translate(${drag.x - 52}px, ${drag.y - 74}px) rotate(3deg)` }}>
          <Poster show={dragged} />
        </div>
      )}
      {asking && (
        <RushmoreDialog
          show={asking.show}
          four={find(board.four)}
          spot={asking.spot}
          onSwap={(spot, as) => drop(asking.show.name, { four: spot, as })}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
