import { expect, it } from "vitest";
import { newsAbout } from "./about";
import { kindOf } from "./kind";
import type { News } from "./story";

let next = 0;
const news = (title: string, names: string[] = [], coming: News["coming"] = null): News => {
  next += 1;
  return { href: `https://a.test/${next}`, source: `Site ${next}`, title, summary: null, picture: null, at: 1_000_000_000 - next, topics: [], kind: kindOf(title) ?? "film", names, coming };
};
const kagurabachi = { anime: { id: 7, title: "Kagurabachi", cover: "", color: null, year: 2027, isSequel: false }, genres: [] };

const STORIES = [
  news("Naruto Shadow Rising Manga Reveals 2027 Release", ["Naruto"]),
  news("One Piece Film God Valley Reveals Teaser Trailer", ["One Piece"]),
  news("One Piece Film Red Returns to Theaters", ["One Piece"]),
  news("Kagurabachi Anime Reveals Release Date", [], kagurabachi),
  news("Naruto Shadow Rising Gets 2027 Manga Release", ["Naruto"]),
  news("Dragon Ball Studio Reveals First Look Trailer for New Shonen Jump Anime"),
];
const about = (label: string, id: number | null = null) => newsAbout(STORIES, { id, label }).map((card) => card.news.title);

it("keeps to one show", () => {
  expect(about("One Piece")).toEqual(["One Piece Film God Valley Reveals Teaser Trailer", "One Piece Film Red Returns to Theaters"]);
});

it.each(["Naruto", "Naruto: Shippuden", "Boruto: Naruto Next Generations"])("has the whole franchise's news once: %s", (label) => {
  expect(about(label)).toEqual(["Naruto Shadow Rising Manga Reveals 2027 Release"]);
});

it("finds an anime that isn't out yet, whatever its page calls it", () => {
  expect(about("カグラバチ", 7)).toEqual(["Kagurabachi Anime Reveals Release Date"]);
});

it("has nothing for a show that isn't in the news, or that's only brought up", () => {
  expect(about("Cowboy Bebop", 1)).toEqual([]);
  expect(about("Dragon Ball")).toEqual([]);
});

/** Real headlines from December 2026, newest first, each with its site. */
const REAL: [string, [string, string][], string[][]][] = [
  ["Naruto", [
    ["ComicBook", "Naruto's Creator May Have Just Teased Madara's Return as the New Manga's Villain"],
    ["ComicBook", "Naruto Creator Confirms New Manga Will Reveal a Missing Piece of the Timeline"],
    ["Anime Hunch", "Naruto Manga Returns To Weekly Shonen Jump In 2027"],
    ["Crunchyroll", "Naruto Shadow Rising Manga Reveals 2027 Release in Weekly Shonen Jump"],
  ], [["Anime Hunch", "Crunchyroll"], ["ComicBook"], ["ComicBook"]]],
  ["One Piece", [
    ["ComicBook", "New One Piece Movie Will Reveal More God Valley Incident Secrets"],
    ["MyAnimeList", "'One Piece Film: God Valley' Reveals Main Staff, Teaser Trailer for August 6 Opening"],
    ["ComicBook", "New One Piece Movie Confirms Release Date With First Look Trailer – Watch Now"],
    ["Crunchyroll", "ONE PIECE FILM GOD VALLEY Anime Movie Announces August 6, 2027 Release in Japan"],
    ["Anime Corner", "One Piece Film God Valley Reveals Teaser Trailer, August 6, 2027 Premiere"],
  ], [["MyAnimeList", "ComicBook", "Crunchyroll", "Anime Corner"], ["ComicBook"]]],
  ["Chainsaw Man", [
    ["ComicBook", "Chainsaw Man Season 2 Confirms 2027 Release With First Look Trailer After 5-Year Wait"],
    ["Crunchyroll", "Chainsaw Man Assassins Arc TV Anime Premieres in Summer 2027"],
    ["MyAnimeList", "'Chainsaw Man: Shikaku-hen' Unveils Supporting Cast, Third Teaser Promo for Summer 2027"],
  ], [["ComicBook", "Crunchyroll", "MyAnimeList"]]],
  ["Jujutsu Kaisen", [
    ["MyAnimeList", "Jujutsu Kaisen: Shimetsu Kaiyuu - Kouhen Reveals Main Staff, Cast Pair, First Promo, Fall 2027 Premiere"],
    ["Crunchyroll", "JUJUTSU KAISEN Season 4 Anime Premieres in October 2027"],
  ], [["MyAnimeList", "Crunchyroll"]]],
  ["Black Clover", [
    ["ComicBook", "Black Clover Season 2 Reveals First Look at Finale"],
    ["Anime Corner", "Black Clover Season 2 Reveals New Battle Trailer and Yami & Nacht Visual Ahead of Finale"],
    ["ComicBook", "Black Clover Season 2 Confirms Finale Release Date With Special Trailer – Watch Now"],
  ], [["ComicBook"], ["Anime Corner"], ["ComicBook"]]],
];
it.each(REAL)("gives each thing that's new one card, the biggest first: %s", (label, headlines, cards) => {
  const stories = headlines.map(([source, title]) => ({ ...news(title, [label]), source }));
  expect(newsAbout(stories, { id: null, label }).map((card) => [card.news, ...card.also].map(({ source }) => source))).toEqual(cards);
});
