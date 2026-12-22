import { toWords } from "./match";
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
    "january japan japanese july june launch launches live look main manga march may member more movie movies music new news next november now of official officially on opening opens october part pair " +
    "premiere premieres project promo promotional release released releases returns returning reveal revealed reveals second season sequel september series set shares show special " +
    "spring staff starts start streams summer super supporting teaser the theme third to trailer tv unveils updated video visual wait watch weekly with winter year years song songs " +
    "1st 2nd 3rd 4th 5th").split(" "),
);

const tellingWords = (title: string, except: Set<string>): Set<string> =>
  new Set(toWords(title).filter((word) => !COMMON.has(word) && !/^\d+$/.test(word) && !except.has(word)));

const shared = (a: Set<string>, b: Set<string>) => [...a].filter((word) => b.has(word)).length;

function isSame(a: News, b: News, about: string[]): boolean {
  if (Math.abs(a.at - b.at) > SAME_NEWS_MS || (a.kind === "manga") !== (b.kind === "manga")) return false;
  // What little there is to say about an anime that isn't out yet is one piece of news.
  if (a.coming && a.coming.anime.id === b.coming?.anime.id) return true;
  const known = new Set(about.flatMap(toWords));
  const [ours, theirs] = [tellingWords(a.title, known), tellingWords(b.title, known)];
  const both = shared(ours, theirs);
  // About the same show: the same news, unless each names something the other doesn't, like two films.
  if (about.length > 0) return both > 0 || ours.size === 0 || theirs.size === 0;
  return both >= 2 && both / Math.min(ours.size, theirs.size) >= 0.6;
}

/**
 * Puts the same news from several sites on one card. The card shows the newest story with a
 * picture. Stories have to be newest first, and `aboutOf` names the shows each is about.
 */
export function group(stories: News[], aboutOf: (news: News) => string[]): Card[] {
  const groups: News[][] = [];
  for (const news of stories) {
    const about = aboutOf(news);
    const same = groups.find((group) => group.some((other) => isSame(other, news, about.filter((name) => aboutOf(other).includes(name)))));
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
