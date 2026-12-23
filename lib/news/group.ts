import { namesOf, toWords } from "./match";
import type { News } from "./story";

/** The same news from one or more sites. */
export interface Card {
  news: News;
  also: News[];
}

const SAME_NEWS_MS = 5 * 24 * 60 * 60 * 1000;

/** Words that headlines have in common, whatever they're about. */
const COMMON = new Set(
  ("a action additional after ahead airs an and anime animated announced announces announcement artist as at august april back be big broadcast broadcasts by cast character " +
    "coming confirmed confirms cour creator date debut debuting debuts december drops ending episode fall feature featuring february film films first five for from get gets getting in into is its " +
    "january japan japanese july june launch launches live look main manga march may member missing more movie movies music new news next november now of official officially on opening opens original october part pair " +
    "premiere premieres project promo promotional release released releases return returns returning reveal revealed reveals second season sequel september series set shares show special story " +
    "spring staff starts start streams summer super supporting teaser the theme third to trailer tv unveils updated video visual wait watch weekly with winter year years song songs " +
    "telling fourth fifth sixth 1st 2nd 3rd 4th 5th").split(" "),
);

const tellingWords = (title: string, except: Set<string>): Set<string> =>
  new Set(toWords(title).filter((word) => !COMMON.has(word) && !/^\d+$/.test(word) && !except.has(word)));

const shared = (a: Set<string>, b: Set<string>) => [...a].filter((word) => b.has(word)).length;

/** "Naruto Returns With New Manga – Watch Trailer" is about a manga too. */
const isManga = ({ kind, title }: News) => kind === "manga" || (/\bmanga\b/i.test(title) && !/\b(?:anime|movie|film|season)\b/i.test(title));

function isSame(a: News, b: News, about: string[]): boolean {
  if (Math.abs(a.at - b.at) > SAME_NEWS_MS || isManga(a) !== isManga(b)) return false;
  // What little there is to say about an anime that isn't out yet is one piece of news.
  if (a.coming && a.coming.anime.id === b.coming?.anime.id) return true;
  // A show rarely gets two new manga in one week, and headlines seldom give the name.
  if (about.length > 0 && isManga(a)) return true;
  const known = new Set(about.flatMap((name) => [...toWords(name), ...namesOf(name).flat()]));
  const [ours, theirs] = [tellingWords(a.title, known), tellingWords(b.title, known)];
  const both = shared(ours, theirs);
  // About the same show: the same news, unless each names something the other doesn't, like two films.
  if (about.length > 0) return both > 0 || ours.size === 0 || theirs.size === 0;
  return both >= 2 && both / Math.min(ours.size, theirs.size) >= 0.6;
}

const DATE = /\b(?:20\d\d|(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2})\b/gi;
const datesIn = (title: string) => new Set((title.match(DATE) ?? []).map((date) => date.toLowerCase()));

/**
 * The same for stories that are all about one show. Its own page has room for each thing that's
 * new, so sharing the name of a film isn't enough: the rest has to match too, or the date does.
 */
export function isSameStory(a: News, b: News, about: string[]): boolean {
  // A site's second story has something the first one didn't.
  if (a.source === b.source || isManga(a) !== isManga(b)) return false;
  const known = new Set(about.flatMap((name) => [...toWords(name), ...namesOf(name).flat()]));
  const [ours, theirs] = [tellingWords(a.title, known), tellingWords(b.title, known)];
  const both = shared(ours, theirs);
  const isSameDate = shared(datesIn(a.title), datesIn(b.title)) > 0;
  // "Season 2 Confirms 2027 Release With Trailer" has only the usual words, so it goes with what fits.
  if (ours.size === 0 || theirs.size === 0) return isSameDate || (a.kind === b.kind && (a.kind === "trailer" || ours.size === theirs.size));
  return both / (ours.size + theirs.size - both) >= 0.6 || (both >= 2 && isSameDate);
}

/**
 * Puts the same news from several sites on one card. The card shows the newest story with a
 * picture. Stories have to be newest first, and `aboutOf` names the shows each is about.
 */
export function group(stories: News[], aboutOf: (news: News) => string[], isSameNews = isSame): Card[] {
  const groups: News[][] = [];
  for (const news of stories) {
    const about = aboutOf(news);
    const same = groups.find((group) => group.some((other) => isSameNews(other, news, about.filter((name) => aboutOf(other).includes(name)))));
    if (same) same.push(news);
    else groups.push([news]);
  }
  return groups.map((group) => {
    const news = group.find(({ picture }) => picture) ?? (group[0] as News);
    const sources = new Set([news.source]);
    const also = group.filter(({ source }) => !sources.has(source) && sources.add(source));
    return { news, also };
  });
}
