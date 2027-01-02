import { animate, spring } from "animejs";
import Link from "next/link";
import { type HTMLAttributes, type ReactNode, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import { isPicture, toTint } from "../../lib/cover";
import type { Grade } from "../../lib/rankings";
import { toLarge } from "../../lib/shows";
import type { Status } from "../../lib/status";
import { isComing } from "../../lib/watching";
import { remember } from "../anime/known";
import { calm } from "../board/calm";
import { SIDES, useSide } from "../side";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { NoCover } from "../board/poster";
import { Choose, StatusTag } from "./choose";
import { usePeek } from "./peek";

/** Keeps "Season 2" together, so the number is never alone on a line. */
export const keepNumber = (title: string) => title.replace(/ (?=\d+$)/, "\u00a0");

export const TITLE = "mt-2 line-clamp-2 text-xl leading-tight font-bold";

export function Cover({ anime, isMarked = false, children, ...pointer }: { anime: Anime; isMarked?: boolean; children?: ReactNode } & Pick<HTMLAttributes<HTMLElement>, "onPointerEnter" | "onPointerLeave">) {
  const [broken, setBroken] = useState<"large" | "both" | null>(null);
  const large = toLarge(anime.cover);
  const hasBoth = large !== anime.cover && !broken;
  return (
    <span className="cover-box" {...pointer}>
      <span className={`frame relative block aspect-[2/3] w-full overflow-hidden ${isMarked ? "outline-6 outline-sun" : ""}`} style={{ backgroundColor: toTint(anime.color) }}>
        {isPicture(anime.cover) && broken !== "both"
          ? (
            <img
              sizes="(min-width: 640px) 200px, 31vw"
              srcSet={hasBoth ? `${anime.cover} 230w, ${large} 460w` : undefined}
              src={anime.cover}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setBroken(hasBoth ? "large" : "both")}
              className="size-full object-cover"
            />
          )
          : <NoCover label={anime.title} />}
        {children}
      </span>
    </span>
  );
}

export function Tick() {
  return (
    <svg className="tick" aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 11.5l5 5L18 6" />
    </svg>
  );
}

interface FindTileProps {
  anime: Anime;
  /** The page it was found on, which its own page links back to: "discover", "watch" or "studio:MADHOUSE". */
  from: string;
  /** When it comes out, in place of its year. */
  when?: string | undefined;
  status?: Status | undefined;
  /** Left out on the watch list, where everything has its own way off. */
  onChoose?: (to: Status | null) => void;
  /** Asks for a grade. Goes with `onChoose`. */
  onGrade?: () => void;
  /** Given while someone marks many: a tap anywhere says they've seen it, or takes that back. */
  onMark?: () => void;
  /** Pointing at it says what it's about. */
  hasPeek?: boolean;
  children?: ReactNode;
}

/** An anime without a grade, to read about or to keep. */
export function FindTile({ anime, from, when, status, onChoose, onGrade, onMark, hasPeek = false, children }: FindTileProps) {
  const peek = usePeek(anime, hasPeek && !onMark);
  const isSeen = status === "seen";
  return (
    <div data-tile data-lively={!onMark || undefined} data-hidden-show={status === "hidden" || undefined} className="relative min-w-0">
      <Link href={`/anime?id=${anime.id}&from=${encodeURIComponent(from)}`} inert={!!onMark} {...peek.trigger} onClick={() => { peek.close(); remember(anime); }} className="flex flex-col">
        <Cover anime={anime} isMarked={isSeen} {...peek.cover} />
        <span className={TITLE}>{keepNumber(anime.title)}</span>
        {when ? <span className="text-lg leading-tight font-bold text-sun">{when}</span> : anime.year && <span className="text-lg leading-tight font-semibold text-paper/70">{anime.year}</span>}
      </Link>
      {onMark && !isComing(anime) ? (
        <button
          type="button"
          className="tap-seen"
          aria-pressed={isSeen}
          aria-label={`Seen ${anime.title}`}
          onClick={({ currentTarget }) => {
            onMark();
            const cover = currentTarget.parentElement?.querySelector(".cover-box");
            if (cover && !calm()) animate(cover, { scale: [0.92, 1], ease: spring({ stiffness: 420, damping: 18 }) });
          }}
        >
          {status && !isSeen && <StatusTag status={status} isComing={isComing(anime)} />}
          <span className="box">{isSeen && <Tick />}</span>
        </button>
      ) : (
        onChoose && onGrade && <Choose title={anime.title} status={status} isComing={isComing(anime)} onChoose={onChoose} onGrade={onGrade} />
      )}
      {peek.card}
      {children}
    </div>
  );
}

/** An anime they know already, with the grade they gave it. */
export function KnownTile({ anime, href, grade }: { anime: Anime; href: string; grade: Grade | "four" | undefined }) {
  const words = SIDES[useSide()];
  const [background, color] = grade && grade !== "four" ? COLORS[grade] : ["var(--color-paper)", "var(--color-page-dark)"];
  return (
    <div data-tile data-lively className="relative min-w-0">
      <Link href={href} onClick={() => remember(anime, href)} className="flex flex-col">
        <Cover anime={anime}>
          <span
            className={`absolute top-0 right-0 py-0.5 pr-2.5 pl-4 font-poster [clip-path:polygon(9px_0,100%_0,100%_100%,0_100%)] ${grade && grade !== "four" ? "text-4xl leading-tight" : "text-sm whitespace-nowrap uppercase sm:text-lg"}`}
            style={{ background, color }}
          >
            {grade === "four" ? "Mt. Rushmore" : grade ? <><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></> : words.done}
          </span>
        </Cover>
        <span className={TITLE}>{keepNumber(anime.title)}</span>
        {anime.year && <span className="text-lg leading-tight font-semibold text-paper/70">{anime.year}</span>}
      </Link>
    </div>
  );
}
