"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Board } from "../../lib/board";
import { nameAll, showsIn } from "../../lib/news/match";
import type { Story } from "../../lib/news/story";
import { type Show, toShow } from "../../lib/shows";
import { DARK, LIGHT } from "../browse/browser";
import { useCollection } from "../collection";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import { Ago } from "./ago";

const AT_FIRST = 25;
const MORE = 24;
/** The big story is the newest one with a picture, unless that means going this far down. */
const LEAD_WITHIN = 8;
const MOST_SHOWS = 2;

const ALL = "All news";
const MINE = "Your shows";

interface CardProps {
  story: Story;
  shows: Show[];
  isLead?: boolean;
}

function Card({ story: { href, title, summary, picture, source, at }, shows, isLead = false }: CardProps) {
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
        <h2>
          <a href={href} target="_blank" rel="noopener noreferrer">{title}<span className="sr-only"> (opens in a new tab)</span></a>
        </h2>
        {summary && (isLead || !hasPicture) && <p className="summary">{summary}</p>}
        <p className="from"><strong>{source}</strong> <Ago at={at} /></p>
        {shows.length > 0 && (
          <p className="about">On your lists: {shows.map((show, i) => <span key={show.name}>{i > 0 && ", "}<ShowLink show={show} /></span>)}</p>
        )}
      </div>
    </article>
  );
}

interface Props {
  stories: Story[];
  listed: Show[];
  start: Board;
}

/** The latest news, newest first. Every story opens on the site that wrote it. */
export function News({ stories, listed, start }: Props) {
  const { shows, watchList } = useCollection(listed, start);
  const [filter, setFilter] = useState(ALL);
  const [most, setMost] = useState(AT_FIRST);

  const about = useMemo(() => {
    const named = nameAll([...shows, ...watchList.map(toShow)]);
    return new Map(stories.map((story) => [story.href, showsIn(story, named).slice(0, MOST_SHOWS)]));
  }, [stories, shows, watchList]);
  const showsFor = ({ href }: Story) => about.get(href) ?? [];

  const matching = stories.filter((story) => filter === ALL || (filter === MINE ? showsFor(story).length > 0 : story.source === filter));
  const lead = matching.slice(0, LEAD_WITHIN).find(({ picture }) => picture);
  const rest = matching.filter((story) => story !== lead);
  const sources = [...new Set(stories.map(({ source }) => source))].sort();

  return (
    <div className="news min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5">
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">Anime news</h1>
        {stories.length === 0 ? (
          <p className="mt-8 text-xl font-semibold">The news didn’t load. It’s tried again every few minutes, so come back soon.</p>
        ) : (
          <>
            <nav aria-label="Which news" className="sideways -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-2 sm:flex-wrap sm:overflow-visible">
              {[ALL, MINE, ...sources].map((name) => (
                <button key={name} type="button" aria-pressed={name === filter} className={name === filter ? DARK : LIGHT} onClick={() => { setFilter(name); setMost(AT_FIRST); }}>{name}</button>
              ))}
            </nav>
            <p className="sr-only" aria-live="polite">{matching.length} {matching.length === 1 ? "story" : "stories"}</p>

            {matching.length === 0 && (
              <div className="mt-8 text-xl font-semibold">
                <p>{shows.length + watchList.length > 0 ? "Nothing about your shows right now." : "News about shows you’ve seen or want to watch goes here."}</p>
                <Link href="/pick" className="site-button mt-4 inline-flex min-h-12 items-center bg-paper px-6 font-bold text-page-dark">Add shows you’ve seen</Link>
              </div>
            )}
            {lead && <Card key={lead.href} story={lead} shows={showsFor(lead)} isLead />}
            <div className="stories">
              {rest.slice(0, most).map((story) => <Card key={story.href} story={story} shows={showsFor(story)} />)}
            </div>
            {rest.length > most && <button type="button" className={`${LIGHT} mt-10`} onClick={() => setMost(most + MORE)}>Show more</button>}
          </>
        )}
      </main>
    </div>
  );
}
