"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { type Board, toRows } from "../../../lib/board";
import type { Anime } from "../../../lib/catalog";
import { COLORS } from "../../../lib/colors";
import type { Show } from "../../../lib/shows";
import { UP_NEXT } from "../../../lib/watching";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { Covers, type Lately, News, Rushmore, Shows } from "../../profile/parts";
import { SiteNav } from "../../site-nav";

const NEXT = 12;

interface Props {
  name: string;
  isMine: boolean;
  shows: Show[];
  board: Board;
  watch: (Anime & { isStarted: boolean })[];
  lately: Lately[];
}

export function Profile({ name, isMine, shows, board, watch, lately }: Props) {
  const rows = toRows(board).filter(({ names }) => names.length > 0);
  const watching = watch.filter(({ isStarted }) => isStarted);
  const wanted = watch.filter(({ isStarted }) => !isStarted);
  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header>
          <h1>{name}</h1>
          {isMine && <p>This is what other people see. <Link href="/me" className="all">Back to your profile</Link></p>}
        </header>

        {board.four.length > 0 && (
          <section aria-labelledby="four">
            <h2 id="four">Mt. Rushmore</h2>
            <Rushmore shows={shows} board={board} />
          </section>
        )}

        <News lately={lately} shows={shows} board={board} watch={watch} />

        {watching.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">Watching now</h2>
            <Covers anime={watching.slice(0, NEXT)} />
          </section>
        )}

        {wanted.length > 0 && (
          <section aria-labelledby="next">
            <h2 id="next">{UP_NEXT}</h2>
            <Covers anime={wanted.slice(0, NEXT)} />
          </section>
        )}

        {rows.map(({ grade, names }) => (
          <section key={grade} className="row" style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
            <h2 aria-label={sayGrade(grade)}><GradeMark grade={grade} /></h2>
            <Shows names={names} shows={shows} />
          </section>
        ))}

        {rows.length === 0 && board.four.length === 0 && watch.length === 0 && <section><p>Nothing here yet.</p></section>}
      </main>
    </div>
  );
}
