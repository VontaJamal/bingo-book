import { useEffect, useMemo, useState } from "react";
import type { Board } from "../../lib/board";
import { type Card, group } from "../../lib/news/group";
import { mentions, nameAll, showsIn, toWords } from "../../lib/news/match";
import type { News } from "../../lib/news/story";
import { reasons, suits, type Taste, tasteOf } from "../../lib/news/taste";
import { fetchGenres } from "../../lib/news/upcoming";
import { factsFor, type Show, toShow } from "../../lib/shows";
import type { useCollection } from "../collection";

/** Shows with these grades are ones they'd rather not hear about. */
const DISLIKED = /^[DF]/;
const LIKED = /^[SAB]/;
const MOST_MAYBE = 12;

/** Genres that were asked for, so that coming back to the page doesn't ask again. */
const asked = new Map<number, string[]>();

/** What someone likes, from their grades, their Mt. Rushmore and their watch list. "loading" until it's known. */
function useTaste(liked: Show[]): Taste | null | "loading" {
  const missing = JSON.stringify(liked.flatMap(({ name, id }) => (id === null || factsFor(name) || asked.has(id) ? [] : [id])).slice(0, 50));
  const [settled, setSettled] = useState("[]");
  useEffect(() => {
    if (missing === "[]") return;
    const controller = new AbortController();
    const { signal } = controller;
    fetchGenres(JSON.parse(missing) as number[], signal).then(
      (found) => {
        for (const id of JSON.parse(missing) as number[]) asked.set(id, found.get(id) ?? []);
        setSettled(missing);
      },
      () => !signal.aborted && setSettled(missing), // The genres saved with the site have to do.
    );
    return () => controller.abort();
  }, [missing]);

  if (missing !== "[]" && settled !== missing) return "loading";
  return tasteOf(liked.map(({ name, id }) => factsFor(name)?.genres ?? asked.get(id ?? 0) ?? []).filter((genres) => genres.length > 0));
}

export interface FeedCard extends Card {
  /** Their own shows that it's about. */
  shows: Show[];
  /** Why it might be for them. */
  because: string[];
}

/** The news in the order someone would want it. */
export function useFeed(news: News[], board: Board, { shows, watchList, isOnWatchList }: Pick<ReturnType<typeof useCollection>, "shows" | "watchList" | "isOnWatchList">) {
  const { followed, liked } = useMemo(() => {
    const gradeOf = ({ name }: Show) => board.grades[name] ?? "";
    const wanted = watchList.map(toShow);
    return {
      followed: [...shows.filter((show) => !DISLIKED.test(gradeOf(show))), ...wanted],
      liked: [...shows.filter((show) => board.four.includes(show.name) || LIKED.test(gradeOf(show))), ...wanted],
    };
  }, [shows, watchList, board]);
  const taste = useTaste(liked);
  /** Added from this page. Their news stays where it is until next time, so that nothing jumps. */
  const [added, setAdded] = useState<ReadonlySet<number>>(new Set());

  const about = useMemo(() => {
    const named = nameAll(followed.filter(({ id }) => id === null || !added.has(id)));
    return new Map(news.map((story) => {
      const direct = showsIn(story, named);
      if (direct.length > 0) return [story.href, direct];
      // Any part of a franchise counts: "Naruto" is in "Boruto: Naruto Next Generations".
      return [story.href, named.filter(({ show }) => story.names.some((name) => mentions(toWords(show.label), toWords(name)))).map(({ show }) => show)];
    }));
  }, [news, followed, added]);

  return useMemo(() => {
    const showsFor = (story: News) => about.get(story.href) ?? [];
    const cards: FeedCard[] = group(news, (story) => [...showsFor(story).map(({ label }) => label), ...story.names, ...(story.coming ? [story.coming.anime.title] : [])]).map((card) => {
      const all = [card.news, ...card.also];
      const coming = card.news.coming ?? card.also.find((story) => story.coming)?.coming ?? null;
      return {
        news: { ...card.news, coming },
        also: card.also,
        shows: [...new Set(all.flatMap(showsFor))],
        because: coming && taste !== "loading" ? reasons(taste, coming.genres) : [],
      };
    });
    const isMine = ({ shows: theirs, news: { coming } }: FeedCard) => theirs.length > 0 || (coming !== null && isOnWatchList(coming.anime.id) && !added.has(coming.anime.id));
    const others = cards.filter((card) => !isMine(card));
    return {
      everything: cards,
      mine: cards.filter(isMine),
      maybe: taste === "loading" ? null : others.filter(({ news: { coming } }) => coming && suits(taste, coming.genres)).slice(0, MOST_MAYBE),
      // A show they've never seen can get a manga too, but that's not a new story to start.
      manga: others.filter(({ news: { kind, coming, names } }) => kind === "manga" && !coming && names.length === 0),
      hasLists: followed.length > 0,
      keepPlace: (id: number) => setAdded((before) => new Set([...before, id])),
    };
  }, [news, about, taste, added, followed, isOnWatchList]);
}
