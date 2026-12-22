import { animate, spring } from "animejs";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import { isPicture, toTint } from "../../lib/cover";
import type { Grade } from "../../lib/rankings";
import { remember } from "../anime/known";
import { calm } from "../board/calm";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { NoCover } from "../board/poster";

const TITLE = "mt-2 line-clamp-2 text-xl leading-tight font-bold";

function Cover({ anime, isMarked = false, children }: { anime: Anime; isMarked?: boolean; children?: ReactNode }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="cover-box">
      <span className={`relative block aspect-[2/3] w-full overflow-hidden ${isMarked ? "outline-6 outline-sun" : ""}`} style={{ backgroundColor: toTint(anime.color) }}>
        {isPicture(anime.cover) && !broken
          ? <img src={anime.cover} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="size-full object-cover" />
          : <NoCover label={anime.title} />}
        {children}
      </span>
    </span>
  );
}

function Tick() {
  return (
    <svg className="tick" aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 11.5l5 5L18 6" />
    </svg>
  );
}

const pop = (element: Element) => {
  if (!calm()) animate(element, { scale: [0.88, 1], ease: spring({ stiffness: 420, damping: 18 }) });
};

/** An anime to tap when you've seen it. */
export function SeenTile({ anime, isSeen, onToggle }: { anime: Anime; isSeen: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      data-tile
      aria-pressed={isSeen}
      onClick={(event) => {
        onToggle();
        pop(event.currentTarget);
      }}
      className="group flex min-w-0 cursor-pointer flex-col text-left"
    >
      <Cover anime={anime} isMarked={isSeen}>
        {isSeen && <span className="absolute top-0 right-0 grid h-11 w-14 place-items-center bg-sun pl-2 text-page-dark [clip-path:polygon(14px_0,100%_0,100%_100%,0_100%)]"><Tick /></span>}
      </Cover>
      <span className={`${TITLE} group-hover:underline`}>{anime.title}</span>
    </button>
  );
}

interface FindTileProps {
  anime: Anime;
  /** The page it was found on, which its own page links back to: "discover", "watch" or "studio:MADHOUSE". */
  from: string;
  /** Left out on the watch list, where everything is on it. */
  isOnList?: boolean;
  /** Already started. A tap here would lose the episode they're on, so its own page is where to change that. */
  isStarted?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}

/** An anime to read about, and to keep for later. */
export function FindTile({ anime, from, isOnList = false, isStarted = false, onToggle, children }: FindTileProps) {
  return (
    <div data-tile className="relative min-w-0">
      <Link href={`/anime?id=${anime.id}&from=${encodeURIComponent(from)}`} onClick={() => remember(anime)} className="group flex flex-col">
        <Cover anime={anime}>
          {isStarted && <span className="absolute top-0 right-0 bg-sun py-1.5 pr-2.5 pl-4 text-lg leading-none font-bold text-page-dark [clip-path:polygon(9px_0,100%_0,100%_100%,0_100%)]">Watching</span>}
        </Cover>
        <span className={`${TITLE} group-hover:underline`}>{anime.title}</span>
        {anime.year && <span className="text-lg leading-tight font-semibold text-paper/70">{anime.year}</span>}
      </Link>
      {onToggle && !isStarted && (
        <button
          type="button"
          aria-pressed={isOnList}
          aria-label={`${anime.title}: ${isOnList ? "on your watch list" : "put it on your watch list"}`}
          title={isOnList ? "On your watch list" : "Put it on your watch list"}
          onClick={(event) => {
            onToggle();
            pop(event.currentTarget);
          }}
          className={`absolute top-0 right-0 grid size-11 cursor-pointer place-items-center text-4xl leading-none font-bold ${isOnList ? "bg-sun text-page-dark" : "bg-page-dark/85 text-paper hover:bg-paper hover:text-page-dark"}`}
        >
          {isOnList ? <Tick /> : <span aria-hidden="true">+</span>}
        </button>
      )}
      {children}
    </div>
  );
}

/** An anime they know already, with the grade they gave it. */
export function KnownTile({ anime, href, grade }: { anime: Anime; href: string; grade: Grade | "four" | undefined }) {
  const [background, color] = grade && grade !== "four" ? COLORS[grade] : ["var(--color-paper)", "var(--color-page-dark)"];
  return (
    <div data-tile className="relative min-w-0">
      <Link href={href} onClick={() => remember(anime)} className="group flex flex-col">
        <Cover anime={anime}>
          <span
            className={`absolute top-0 right-0 py-0.5 pr-2.5 pl-4 font-poster [clip-path:polygon(9px_0,100%_0,100%_100%,0_100%)] ${grade && grade !== "four" ? "text-4xl leading-tight" : "text-sm whitespace-nowrap uppercase sm:text-lg"}`}
            style={{ background, color }}
          >
            {grade === "four" ? "Mt. Rushmore" : grade ? <><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></> : "Seen"}
          </span>
        </Cover>
        <span className={`${TITLE} group-hover:underline`}>{anime.title}</span>
        {anime.year && <span className="text-lg leading-tight font-semibold text-paper/70">{anime.year}</span>}
      </Link>
    </div>
  );
}

/** Empty covers in the places the real ones will take. */
export function Blanks({ count = 12 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <span key={i} aria-hidden="true" className="blank mb-12 block aspect-[2/3]" />
  ));
}
