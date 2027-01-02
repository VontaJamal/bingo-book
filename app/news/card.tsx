import Image from "next/image";
import { useState } from "react";
import { useListName } from "../side";
import type { Anime } from "../../lib/catalog";
import { KINDS } from "../../lib/news/kind";
import { DARK, LIGHT } from "../browse/browser";
import { ShowLink } from "../show-link";
import { Ago } from "./ago";
import type { FeedCard } from "./use-feed";

const MOST_SHOWS = 2;

interface CardProps {
  card: FeedCard;
  isLead?: boolean;
  /** Left out where the heading already says what kind of news it is. */
  hasKind?: boolean;
  isOnWatchList?: boolean;
  onWatch?: (anime: Anime, isOn: boolean) => void;
}

/** One story. It opens on the site that wrote it. */
export function Card({ card: { news, shows, because }, isLead = false, hasKind = true, isOnWatchList = false, onWatch }: CardProps) {
  const list = useListName();
  const { href, title, summary, picture, source, at, kind, coming } = news;
  const [broken, setBroken] = useState(false);
  const hasPicture = picture !== null && !broken;
  return (
    <article data-tile className="story" data-lead={isLead || undefined} data-plain={!hasPicture || undefined}>
      {hasPicture && (
        <div className="cover-box">
          <Image
            src={picture}
            alt=""
            width={960}
            height={540}
            sizes={isLead ? "(max-width: 900px) 100vw, 60vw" : "(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 420px"}
            preload={isLead}
            onError={() => setBroken(true)}
          />
        </div>
      )}
      <div className="words">
        {hasKind && <p className="kind">{KINDS[kind]}</p>}
        <h3>
          <a href={href} target="_blank" rel="noopener noreferrer">{title}<span className="sr-only"> (opens in a new tab)</span></a>
        </h3>
        {summary && (isLead || !hasPicture) && <p className="summary">{summary}</p>}
        <p className="from"><strong>{source}</strong> <Ago at={at} /></p>
        {because.length > 0 && onWatch && <p className="because">You like {because.join(" and ").toLowerCase()}</p>}
        {coming && onWatch && (
          <button type="button" aria-pressed={isOnWatchList} className={`watch ${isOnWatchList ? DARK : LIGHT}`} onClick={() => onWatch(coming.anime, !isOnWatchList)}>
            {isOnWatchList ? `On your ${list}` : `Add to ${list === "list" ? "my list" : list}`}<span className="sr-only">: {coming.anime.title}</span>
          </button>
        )}
        {shows.length > 0 && (
          <p className="about">On your lists: {shows.slice(0, MOST_SHOWS).map((show, i) => <span key={show.name}>{i > 0 && ", "}<ShowLink show={show} /></span>)}</p>
        )}
      </div>
    </article>
  );
}

/** The shape of a story, for the moment before the real ones are there. */
export const BlankCard = ({ isLead = false }: { isLead?: boolean }) => (
  <div className="story" data-lead={isLead || undefined} aria-hidden="true">
    <span className="cover-box blank block" />
    <span className="words block">
      <span className="blank block h-[17px] w-24" />
      <span className={`blank mt-2 block ${isLead ? "h-28" : "h-12"}`} />
      <span className="blank mt-3 block h-[18px] w-40" />
    </span>
  </div>
);
