"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { type Board, toRows } from "../../../lib/board";
import type { Anime } from "../../../lib/catalog";
import { COLORS } from "../../../lib/colors";
import type { Offer } from "../../../lib/connection";
import type { Role } from "../../../lib/family";
import { favoriteOf, type Show } from "../../../lib/shows";
import { THEIRS } from "../../../lib/watching";
import { GradeMark, sayGrade } from "../../board/grade-mark";
import { Connect } from "../../connect/connect";
import { Player } from "../../music/player";
import { AllTimeFavorite, Covers, type Lately, News, Rushmore, Shows } from "../../profile/parts";
import { Held, Teen } from "../../profile/switches";
import { SiteNav } from "../../site-nav";
import { splitWanted } from "../../watch/split-wanted";
import { PageName } from "../../way-back";
import { useEpisodes } from "../../watch/use-episodes";

const NEXT = 12;

interface Props {
  name: string;
  handle: string;
  /** Connecting with them. Null on someone's own. */
  offer: Offer | null;
  isMine: boolean;
  isHeld: boolean;
  isTeen: boolean;
  /** Who a kid lets see this. Only there for themselves. */
  parents: Role[];
  shows: Show[];
  board: Board;
  watch: (Anime & { isStarted: boolean })[];
  lately: Lately[];
  /** Blocking and deleting them, for the owner of the site. */
  controls: ReactNode;
}

export function Profile({ name, handle, offer, isMine, isHeld, isTeen, parents, shows, board, watch, lately, controls }: Props) {
  const rows = toRows(board).filter(({ names }) => names.length > 0);
  const favorite = favoriteOf(shows, board);
  const watching = watch.filter(({ isStarted }) => isStarted);
  const wanted = watch.filter(({ isStarted }) => !isStarted);
  const { upNext, upcoming } = splitWanted(wanted, useEpisodes(wanted.map(({ id }) => id)));
  return (
    <div className="manga me">
      <PageName name={isMine ? "your profile" : `${name}’s rankings`} />
      <SiteNav />
      <main>
        <header>
          <h1>{name}</h1>
          {isMine && <p>{isTeen ? <Teen parents={parents} /> : isHeld ? <Held /> : "This is what other people see."} <Link href="/me" className="all">Back to your profile</Link></p>}
          {!isMine && isTeen && <p>{name} lets you see this. <Link href="/me" className="all">Go to your profile</Link></p>}
          {offer && <Connect name={name} handle={handle} offer={offer} />}
        </header>
        {controls}

        {board.music && (
          <section aria-label="Music">
            <Player url={board.music} />
          </section>
        )}

        {favorite && (
          <section aria-labelledby="favorite">
            <h2 id="favorite">All-time favorite</h2>
            <AllTimeFavorite favorite={favorite} />
          </section>
        )}

        {board.four.length > 0 && (
          <section aria-labelledby="four">
            <h2 id="four">Mt. Rushmore</h2>
            <Rushmore shows={shows} board={board} />
          </section>
        )}

        <News lately={lately} shows={shows} board={board} watch={watch} />

        {watching.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">{THEIRS.watching}</h2>
            <Covers anime={watching.slice(0, NEXT)} />
          </section>
        )}

        {upNext.length > 0 && (
          <section aria-labelledby="next">
            <h2 id="next">{THEIRS.wanted}</h2>
            <Covers anime={upNext.slice(0, NEXT)} />
          </section>
        )}

        {upcoming.length > 0 && (
          <section aria-labelledby="upcoming">
            <h2 id="upcoming">{THEIRS.upcoming}</h2>
            <Covers anime={upcoming.slice(0, NEXT).map(({ anime }) => anime)} />
          </section>
        )}

        {rows.map(({ grade, names }) => (
          <section key={grade} className="row" style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
            <h2 aria-label={sayGrade(grade)}><GradeMark grade={grade} /></h2>
            <Shows names={names} shows={shows} />
          </section>
        ))}

        {!favorite && !board.music && rows.length === 0 && board.four.length === 0 && watch.length === 0 && <section><p>Nothing here yet.</p></section>}
      </main>
    </div>
  );
}
