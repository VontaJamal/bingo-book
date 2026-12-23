"use client";

import "./news.css";
import { useId, useLayoutEffect, useMemo, useState } from "react";
import { newsAbout } from "../../lib/news/about";
import type { News } from "../../lib/news/story";
import { Card } from "./card";

const FRESH_MS = 10 * 60 * 1000;
const AT_FIRST = 3;

/** The last answer, so the next page about an anime has its news right away. */
let known: News[] = [];
let asked: { at: number; answer: Promise<News[]> } | null = null;

async function load(): Promise<News[]> {
  // Anything else the page asks for goes first.
  const response = await fetch("/news/latest", { priority: "low" });
  if (!response.ok) throw new Error(`The news answered ${response.status}`);
  known = (await response.json()) as News[];
  return known;
}

/** Every story there is. Asked for once, and again after a while. */
export function askNews(): Promise<News[]> {
  if (asked && Date.now() - asked.at < FRESH_MS) return asked.answer;
  const answer = load();
  asked = { at: Date.now(), answer };
  answer.catch(() => { asked = null; });
  return answer;
}

/** What's new with one anime and its franchise. Without any news, there's nothing here. */
export function LatestNews({ id, label }: { id: number | null; label: string }) {
  const [stories, setStories] = useState(known);
  const [isOpen, setIsOpen] = useState(false);
  const title = useId();
  const cards = useMemo(() => newsAbout(stories, { id, label }), [stories, id, label]);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    let isGone = false;
    // The page is complete without it, so when the news is down there's just no section.
    askNews().then((found) => isGone || setStories(found), () => {});
    return () => { isGone = true; };
  }, []);

  if (cards.length === 0) return null;
  return (
    <section className="latest" aria-labelledby={title}>
      <h2 id={title}>Latest news</h2>
      <div className="stories">
        {(isOpen ? cards : cards.slice(0, AT_FIRST)).map((card) => <Card key={card.news.href} card={{ ...card, shows: [], because: [] }} />)}
      </div>
      {cards.length > AT_FIRST && (
        <button type="button" className="quiet" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? "Show less news" : `Show ${cards.length - AT_FIRST} more`}
        </button>
      )}
    </section>
  );
}
