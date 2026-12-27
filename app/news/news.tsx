"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import type { Board } from "../../lib/board";
import type { News as Story } from "../../lib/news/story";
import type { Show } from "../../lib/shows";
import { DARK, LIGHT } from "../browse/browser";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { useIsHere } from "../use-is-here";
import { BlankCard, Card } from "./card";
import { type FeedCard, useFeed } from "./use-feed";

const AT_FIRST = 24;

function Section({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="news-section">
      <h2>{title}</h2>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </section>
  );
}

/** For someone without any shows yet. */
const Invite = () => (
  <div className="mt-6 text-xl font-semibold">
    <p>This is news about every show. Add yours, and the page picks out what’s for you.</p>
    <Link href="/discover?mark=seen" className="site-button mt-4 inline-flex min-h-12 items-center bg-paper px-6 font-bold text-page-dark">Add shows you’ve seen</Link>
  </div>
);

/** The page before anyone's lists are known, in the shape it's about to have. */
const BlankNews = () => (
  <>
    <div className="unless-lists">
      <Invite />
      <div className="stories">{Array.from({ length: 8 }, (_, i) => <BlankCard key={i} />)}</div>
    </div>
    <div className="if-lists">
      <div className="mt-4 flex gap-2 py-2" aria-hidden="true"><span className="blank h-12 w-24" /><span className="blank h-12 w-32" /></div>
      <Section title="Your shows"><BlankCard isLead /></Section>
    </div>
  </>
);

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
          <BlankNews />
        ) : (
          <>
            {hasLists ? (
              <div className="mt-4 flex flex-wrap gap-2 py-2" role="group" aria-label="Which news">
                <button type="button" aria-pressed={!isAll} className={isAll ? LIGHT : DARK} onClick={() => setWantsAll(false)}>For you</button>
                <button type="button" aria-pressed={isAll} className={isAll ? DARK : LIGHT} onClick={() => setWantsAll(true)}>Every show</button>
              </div>
            ) : (
              <Invite />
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
                  <Section title="New manga"><div className="stories">{manga.map((card) => <Card key={card.news.href} card={card} hasKind={false} />)}</div></Section>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
