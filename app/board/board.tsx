"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { type Board, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import type { Show } from "../../lib/shows";
import { GradeMark, sayGrade } from "./grade-mark";
import { Poster } from "./poster";
import { useBoard } from "./use-board";
import { useDrag } from "./use-drag";

const LAYOUTS = [
  { id: "panels", name: "1. Panels" },
  { id: "names", name: "2. Names" },
] as const;
type Layout = (typeof LAYOUTS)[number]["id"];

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How many panels fit side by side, so that each line can be its own strip. */
function useColumns() {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(8);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth;
      setColumns(width < 720 ? 3 : Math.max(4, Math.min(9, Math.floor((width - 200) / 145))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, columns };
}

const chunk = <T,>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

export function BoardPage({ shows, start }: { shows: Show[]; start: Board }) {
  const { board, place } = useBoard(start);
  const [layout, setLayout] = useState<Layout>("panels");
  const [peek, setPeek] = useState<Show | null>(null);
  const peekBox = useRef<HTMLDivElement>(null);
  const moved = useRef("");
  const { ref: root, columns } = useColumns();
  const { drag, area } = useDrag((name, to) => {
    moved.current = name;
    setPeek(null);
    place(name, to);
  });

  const byName = new Map(shows.map((show) => [show.name, show]));
  const find = (names: string[]) => names.flatMap((name) => byName.get(name) ?? []);
  const lifted = (show: Show) => drag?.name === show.name || undefined;
  const dragged = drag && byName.get(drag.name);

  useEffect(() => {
    const asked = LAYOUTS.find((l) => l.id === location.hash.slice(1));
    if (asked) setLayout(asked.id);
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

  const choose = (next: Layout) => {
    setLayout(next);
    setPeek(null);
    history.replaceState(null, "", `#${next}`);
  };

  /** In the names layout, a show's cover comes up beside its name. */
  const peekAt = (show: Show, event: PointerEvent) => {
    const box = peekBox.current;
    if (!box || event.pointerType === "touch") return;
    const name = event.currentTarget.getBoundingClientRect();
    const fits = name.right + 20 + box.offsetWidth < innerWidth;
    const x = fits ? name.right + 20 : Math.max(0, name.left - 20 - box.offsetWidth);
    const y = Math.min(Math.max(12, name.top + name.height / 2 - box.offsetHeight / 2), innerHeight - box.offsetHeight - 12);
    setPeek(show);
    if (peek && !calm()) animate(box, { translateX: x, translateY: y, duration: 280, ease: "outExpo" });
    else animate(box, { translateX: x, translateY: y, duration: 0 });
  };

  return (
    <div ref={root} className={`manga board ${layout} ${drag ? "dragging" : ""}`} {...area}>
      <main>
        <section className="four" aria-labelledby="four">
          <h1 id="four">Mt. Rushmore</h1>
          <ol>
            {find(board.four).map((show, i) => (
              <li key={show.name} data-show={show.name} data-drop={`four:${i}`} data-lifted={lifted(show)} data-over={drag?.over === `four:${i}` || undefined}>
                <Link href={`/show/${show.slug}`} draggable={false}>
                  <span className="art"><Poster show={show} big /></span>
                  <h2>{show.label}</h2>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <div className="rows" onPointerLeave={() => setPeek(null)}>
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
              {layout === "panels" ? (
                <div className="strips">
                  {chunk(find(names), columns).map((line) => (
                    <ul key={line[0]?.name}>
                      {line.map((show) => (
                        <li key={show.name} data-show={show.name} data-lifted={lifted(show)}>
                          <Link href={`/show/${show.slug}`} draggable={false}>
                            <span className="art"><Poster show={show} /></span>
                            <span className="name">{show.label}</span>
                          </Link>
                        </li>
                      ))}
                      {Array.from({ length: columns - line.length }, (_, i) => <li key={i} className="gap" aria-hidden="true" />)}
                    </ul>
                  ))}
                </div>
              ) : (
                <ul className="credits">
                  {find(names).map((show) => (
                    <li key={show.name} data-show={show.name} data-lifted={lifted(show)}>
                      <Link href={`/show/${show.slug}`} draggable={false} onPointerEnter={(event) => peekAt(show, event)}>{show.label}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <div ref={peekBox} className="peek" aria-hidden="true" data-on={(peek && !drag) || undefined}>
            {peek && <Poster key={peek.name} show={peek} />}
          </div>
        </div>
      </main>

      {drag && dragged && (
        <div className="ghost" aria-hidden="true" style={{ transform: `translate(${drag.x - 52}px, ${drag.y - 74}px) rotate(3deg)` }}>
          <Poster show={dragged} />
        </div>
      )}

      <nav className="switch" aria-label="Rankings layout">
        {LAYOUTS.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={layout === id} onClick={() => choose(id)}>{name}</button>
        ))}
      </nav>
    </div>
  );
}
