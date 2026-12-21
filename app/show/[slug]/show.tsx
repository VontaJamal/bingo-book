"use client";

import { animate, createTimeline, stagger } from "animejs";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { Board, ShowFacts } from "../../../lib/board";
import { fetchSynopsis } from "../../../lib/catalog";
import { COLORS } from "../../../lib/colors";
import { GRADES } from "../../../lib/rankings";
import type { Show } from "../../../lib/shows";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { Poster } from "../../board/poster";
import { useBoard } from "../../board/use-board";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function useSynopsis(id: number | undefined) {
  const [synopsis, setSynopsis] = useState<string | null>(null);
  useEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    // The page is complete without it, so a busy catalog just means no synopsis.
    fetchSynopsis(id, controller.signal).then(setSynopsis, () => {});
    return () => controller.abort();
  }, [id]);
  return synopsis;
}

const episodes = (count: number) => (count === 1 ? "1 episode" : `${count} episodes`);

export function ShowPage({ show, facts, shows, start }: { show: Show; facts: ShowFacts | null; shows: Show[]; start: Board }) {
  const { board, place } = useBoard(start);
  const synopsis = useSynopsis(show.isFranchise ? undefined : show.cover?.id);
  const root = useRef<HTMLElement>(null);

  const spot = board.four.indexOf(show.name);
  const grade = board.grades[show.name];
  const colors = grade ? COLORS[grade] : (["#f3f1ea", "#0b0b0d"] as const);

  useEffect(() => {
    if (!root.current || calm()) return;
    const at = (selector: string) => root.current?.querySelectorAll(selector) ?? [];
    const timeline = createTimeline({ defaults: { ease: "outExpo" } })
      .add(at(".cover"), { translateX: [-140, 0], opacity: [0, 1], duration: 620 }, 0)
      .add(at("h1"), { translateX: [90, 0], opacity: [0, 1], duration: 620 }, 90);
    const others = at(".related li");
    if (others.length > 0) timeline.add(others, { translateY: [40, 0], opacity: [0, 1], delay: stagger(45), duration: 520 }, 260);
  }, []);

  // The stamp lands on arrival, and again each time the grade changes.
  useEffect(() => {
    const element = root.current?.querySelector(".stamp");
    if (element && !calm()) animate(element, { scale: [2.2, 1], opacity: [0, 1], duration: 380, ease: "outExpo" });
  }, [grade]);

  const line = show.isFranchise
    ? ["The whole franchise"]
    : [facts?.year, facts?.format, facts?.episodes && facts.episodes > 1 && episodes(facts.episodes), facts?.studio].filter(Boolean);
  const inList = new Map(shows.map((other) => [other.cover?.id, other]));
  const related = facts?.related.filter((other) => show.isFranchise || other.id !== show.cover?.id) ?? [];

  return (
    <main ref={root} className="manga show" style={{ "--c": colors[0], "--on": colors[1] } as CSSProperties}>
      <div className="banner" data-plain={!facts?.banner || undefined} style={facts?.banner ? { backgroundImage: `url("${facts.banner}")` } : undefined} />
      <Link className="back" href="/board">Back to the board</Link>

      <header>
        <div className="cover art"><Poster show={show} big /></div>
        <div className="words">
          <h1>{show.label}</h1>
          {line.length > 0 && <p className="facts">{line.join("  ·  ")}</p>}
          {facts && facts.genres.length > 0 && <p className="genres">{facts.genres.join(", ")}</p>}
          <p className="stamp" data-long={!grade || undefined} aria-label={grade ? `Grade ${sayGrade(grade)}` : undefined}>
            {grade ? <GradeMark grade={grade} /> : "Mt. Rushmore"}
          </p>
        </div>
      </header>

      <div className="body">
        <section className="change" aria-labelledby="grade">
          {spot >= 0 ? (
            <div>
              <h2 id="grade">Swap it off Mt. Rushmore</h2>
              <p>There are always four, so open the show that should take its place and put it up there.</p>
            </div>
          ) : (
            <>
              <div>
                <h2 id="grade">Change the grade</h2>
                <div className="grades">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-label={sayGrade(g)}
                      aria-pressed={g === grade}
                      style={{ "--c": COLORS[g][0], "--on": COLORS[g][1] } as CSSProperties}
                      onClick={() => place(show.name, { grade: g })}
                    >
                      <GradeMark grade={g} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3>Or put it on Mt. Rushmore in place of</h3>
                <div className="swap">
                  {board.four.map((name, i) => (
                    <button key={name} type="button" onClick={() => place(show.name, { four: i })}>
                      {shows.find((other) => other.name === name)?.label ?? name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>

        {(show.note || synopsis) && (
          <section aria-label="About">
            {show.note && <p className="note">{show.note}</p>}
            {synopsis && <p className="synopsis">{synopsis}</p>}
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section className="related" aria-labelledby="related">
          <h2 id="related">{show.isFranchise ? "All of it counts" : "More of it"}</h2>
          <ul>
            {related.map((other) => {
              const mine = inList.get(other.id);
              const card = (
                <>
                  <span className="art"><Poster show={{ label: other.title, cover: { ...other, large: other.cover, extraLarge: other.cover, color: null } }} /></span>
                  <span className="name">{other.title}</span>
                  <span className="when">{[other.year, other.format].filter(Boolean).join(", ")}</span>
                </>
              );
              return <li key={other.id}>{mine && mine.name !== show.name ? <Link href={`/show/${mine.slug}`}>{card}</Link> : card}</li>;
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
