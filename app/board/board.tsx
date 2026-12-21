"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Board, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { GradeMark, sayGrade } from "./grade-mark";
import { Poster } from "./poster";
import { SwapDialog } from "./swap-dialog";
import { useBoard } from "./use-board";
import { useDrag } from "./use-drag";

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
  const byName = new Map(shows.map((show) => [show.name, show]));
  const [asking, setAsking] = useState<{ show: Show; spot: number } | null>(null);
  const moved = useRef("");
  const { ref: root, columns } = useColumns();
  const { drag, area } = useDrag((name, to) => {
    const show = byName.get(name);
    // Taking a show off Mt. Rushmore is a big deal, so a drop there asks first.
    if (show && "four" in to && !board.four.includes(name)) return setAsking({ show, spot: to.four });
    moved.current = name;
    place(name, to);
  });

  const find = (names: string[]) => names.flatMap((name) => byName.get(name) ?? []);
  const lifted = (show: Show) => drag?.name === show.name || undefined;
  const dragged = drag && byName.get(drag.name);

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

  return (
    <div ref={root} className={`manga board ${drag ? "dragging" : ""}`} {...area}>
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

        <div className="rows">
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
            </section>
          ))}
        </div>
      </main>

      {drag && dragged && (
        <div className="ghost" aria-hidden="true" style={{ transform: `translate(${drag.x - 52}px, ${drag.y - 74}px) rotate(3deg)` }}>
          <Poster show={dragged} />
        </div>
      )}
      {asking && (
        <SwapDialog
          show={asking.show}
          four={find(board.four)}
          spot={asking.spot}
          onSwap={(spot) => {
            moved.current = asking.show.name;
            place(asking.show.name, { four: spot });
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
