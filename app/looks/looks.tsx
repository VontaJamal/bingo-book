"use client";

import { animate, stagger } from "animejs";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Board, type BoardShow, move, toRows } from "../../lib/board";
import type { Grade } from "../../lib/rankings";
import { useDrag } from "./use-drag";

const LOOKS = [
  { id: "dark", name: "1. Dark" },
  { id: "manga", name: "2. Manga page" },
  { id: "heat", name: "3. Heat" },
] as const;
type Look = (typeof LOOKS)[number]["id"];

/** Fire to ice, no greens, with a step for every plus and minus. [ground, text] */
const COLORS: Record<Grade, [string, string]> = {
  "S+": ["#ff2412", "#fff"], S: ["#d41608", "#fff"], "S-": ["#a51006", "#fff"],
  "A+": ["#ff8126", "#1c0a00"], A: ["#dd5f08", "#1c0a00"], "A-": ["#a94703", "#fff"],
  "B+": ["#dba43f", "#1c1000"], B: ["#b07e3c", "#1c1000"], "B-": ["#7b5b3d", "#fff"],
  "C+": ["#8296a8", "#0a1420"], C: ["#56738f", "#fff"], "C-": ["#3d5878", "#fff"],
  "D+": ["#3a55c4", "#fff"], D: ["#273fa3", "#fff"], "D-": ["#1b2c7d", "#fff"],
  "F+": ["#161f56", "#fff"], F: ["#0c1136", "#fff"],
};

const say = (grade: Grade) => grade.replace("+", " plus").replace("-", " minus");
const print = (grade: Grade) => grade.replace("-", "−");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Poster({ show, big = false }: { show: BoardShow; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  const src = big ? show.cover?.extraLarge : show.cover?.large;
  if (!src || broken) return <span className="poster blank" aria-hidden="true">{show.label}</span>;
  return <img className="poster" src={src} alt="" draggable={false} loading={big ? "eager" : "lazy"} onError={() => setBroken(true)} />;
}

export function Looks({ shows, start }: { shows: BoardShow[]; start: Board }) {
  const [look, setLook] = useState<Look>("dark");
  const [board, setBoard] = useState(start);
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef("");
  const { drag, area } = useDrag((name, to) => {
    moved.current = name;
    setBoard((current) => move(current, name, to));
  });

  const byName = new Map(shows.map((show) => [show.name, show]));
  const find = (name: string): BoardShow => byName.get(name) ?? { name, label: name, cover: null };

  useEffect(() => {
    const asked = LOOKS.find((l) => l.id === location.hash.slice(1));
    if (asked) setLook(asked.id);
  }, []);

  useEffect(() => {
    const four = root.current?.querySelectorAll(".four .poster");
    if (four && !calm()) {
      animate(four, { scale: [1.18, 1], opacity: [0, 1], delay: stagger(90), duration: 620, ease: "outExpo" });
    }
  }, [look]);

  useEffect(() => {
    const show = moved.current && root.current?.querySelector(`[data-show="${CSS.escape(moved.current)}"]`);
    moved.current = "";
    if (show && !calm()) animate(show, { scale: [1.35, 1], duration: 420, ease: "outExpo" });
  }, [board]);

  const choose = (next: Look) => {
    setLook(next);
    history.replaceState(null, "", `#${next}`);
    scrollTo(0, 0);
  };

  return (
    <div ref={root} className={`look ${look} ${drag ? "dragging" : ""}`} {...area}>
      <main>
        <section className="four" aria-labelledby="four">
          <h1 id="four">Mt. Rushmore</h1>
          <ol>
            {board.four.map((name, i) => (
              <li key={name} data-show={name} data-drop={`four:${i}`} data-over={drag?.over === `four:${i}` || undefined}>
                <Poster show={find(name)} big />
                <h2>{find(name).label}</h2>
              </li>
            ))}
          </ol>
        </section>

        {toRows(board).filter((row) => row.names.length > 0 || drag).map(({ grade, names }) => (
          <section
            key={grade}
            className="row"
            data-grade={grade}
            data-drop={grade}
            data-over={drag?.over === grade || undefined}
            style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}
          >
            <h2 aria-label={say(grade)}>{print(grade)}</h2>
            <ul>
              {names.map((name) => (
                <li key={name} data-show={name} data-lifted={drag?.name === name || undefined}>
                  <Poster show={find(name)} />
                  <span className="title">{find(name).label}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      {drag && (
        <div className="ghost" aria-hidden="true" style={{ transform: `translate(${drag.x - 48}px, ${drag.y - 68}px) rotate(3deg)` }}>
          <Poster show={find(drag.name)} />
        </div>
      )}

      <nav className="switch" aria-label="Looks">
        {LOOKS.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={look === id} onClick={() => choose(id)}>{name}</button>
        ))}
      </nav>
    </div>
  );
}
