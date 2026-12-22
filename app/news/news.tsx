"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import type { Board } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { KINDS } from "../../lib/news/kind";
import type { News as Story } from "../../lib/news/story";
import type { Show } from "../../lib/shows";
import { DARK, LIGHT } from "../browse/browser";
import { useCollection } from "../collection";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import { Ago } from "./ago";
import { type FeedCard, useFeed } from "./use-feed";

const AT_FIRST = 24;
const MOST_SHOWS = 2;

interface CardProps {
  card: FeedCard;
  isLead?: boolean;
  isOnWatchList?: boolean;
  onWatch?: (anime: Anime, isOn: boolean) => void;
}

function Card({ card: { news, also, shows, because }, isLead = false, isOnWatchList = false, onWatch }: CardProps) {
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
        <p className="kind">{KINDS[kind]}</p>
        <h3>
          <a href={href} target="_blank" rel="noopener noreferrer">{title}<span className="sr-only"> (opens in a new tab)</span></a>
        </h3>
        {summary && (isLead || !hasPicture) && <p className="summary">{summary}</p>}
        <p className="from"><strong>{source}</strong> <Ago at={at} /></p>
        {also.length > 0 && (
          <p className="also">Also on {also.map((other, i) => <span key={other.href}>{i > 0 && ", "}<a href={other.href} target="_blank" rel="noopener noreferrer">{other.source}<span className="sr-only"> (opens in a new tab)</span></a></span>)}</p>
        )}
        {because.length > 0 && onWatch && <p className="because">You like {because.join(" and ").toLowerCase()}</p>}
        {coming && onWatch && (
          <button type="button" aria-pressed={isOnWatchList} className={`watch ${isOnWatchList ? DARK : LIGHT}`} onClick={() => onWatch(coming.anime, !isOnWatchList)}>
            {isOnWatchList ? "On your watch list" : "Add to watch list"}<span className="sr-only">: {coming.anime.title}</span>
          </button>
        )}
        {shows.length > 0 && (
          <p className="about">On your lists: {shows.slice(0, MOST_SHOWS).map((show, i) => <span key={show.name}>{i > 0 && ", "}<ShowLink show={show} /></span>)}</p>
        )}
      </div>
    </article>
  );
}

function Section({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="news-section">
      <h2>{title}</h2>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </section>
  );
}

const never = () => () => {};
/** False while the page is being built, when nobody's lists are known yet. */
const useIsHere = () => useSyncExternalStore(never, () => true, () => false);

interface Props {
  stories: Story[];
  listed: Show[];
  start: Board;
}

/** News about someone's shows first, then what they might like. Every story opens on the site that wrote it. */
export function News({ stories, listed, start }: Props) {
  const isHere = useIsHere();
  const collection = useCollection(listed, start);
  const { everything, mine, maybe, manga, hasLists, keepPlace } = useFeed(stories, collection.board, collection);
  const [wantsAll, setWantsAll] = useState(false);
  const [most, setMost] = useState(AT_FIRST);

  const isAll = wantsAll || !hasLists;
  const lead = mine.find(({ news }) => news.picture);
  const cardFor = (card: FeedCard) => <Card key={card.news.href} card={card} />;
  const maybeFor = (card: FeedCard) => {
    const id = card.news.coming?.anime.id;
    return (
      <Card
        key={card.news.href}
        card={card}
        isOnWatchList={id !== undefined && collection.isOnWatchList(id)}
        onWatch={(anime, isOn) => {
          keepPlace(anime.id);
          collection.setWatch(anime, isOn);
        }}
      />
    );
  };

  return (
    <div className="news min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5">
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">Anime news</h1>
        {stories.length === 0 ? (
          <p className="mt-8 text-xl font-semibold">The news didn’t load. It’s tried again every few minutes, so come back soon.</p>
        ) : !isHere ? (
          <div className="stories" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <span key={i} className="blank block aspect-[4/3]" />)}</div>
        ) : (
          <>
            {hasLists ? (
              <div className="mt-4 flex flex-wrap gap-2 py-2" role="group" aria-label="Which news">
                <button type="button" aria-pressed={!isAll} className={isAll ? LIGHT : DARK} onClick={() => setWantsAll(false)}>For you</button>
                <button type="button" aria-pressed={isAll} className={isAll ? DARK : LIGHT} onClick={() => setWantsAll(true)}>Every show</button>
              </div>
            ) : (
              <div className="mt-6 text-xl font-semibold">
                <p>This is news about every show. Add yours, and the page picks out what’s for you.</p>
                <Link href="/pick" className="site-button mt-4 inline-flex min-h-12 items-center bg-paper px-6 font-bold text-page-dark">Add shows you’ve seen</Link>
              </div>
            )}

            {isAll ? (
              <>
                <h2 className="sr-only">Every show</h2>
                <div className="stories">{everything.slice(0, most).map(cardFor)}</div>
                {everything.length > most && <button type="button" className={`${LIGHT} mt-10`} onClick={() => setMost(most + AT_FIRST)}>Show more</button>}
              </>
            ) : (
              <>
                <Section title="Your shows">
                  {mine.length === 0 && <p className="lead">Nothing new about your shows in the last few days.</p>}
                  {lead && <Card key={lead.news.href} card={lead} isLead />}
                  <div className="stories">{mine.filter((card) => card !== lead).map(cardFor)}</div>
                </Section>
                {maybe && maybe.length > 0 && (
                  <Section title="You might watch this" lead="Coming up, and close to what you grade highly. Put one on your watch list to follow its news.">
                    <div className="stories">{maybe.map(maybeFor)}</div>
                  </Section>
                )}
                {manga.length > 0 && (
                  <Section title="New manga"><div className="stories">{manga.map(cardFor)}</div></Section>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
