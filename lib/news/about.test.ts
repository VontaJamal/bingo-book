import { expect, it } from "vitest";
import { newsAbout } from "./about";
import { kindOf } from "./kind";
import type { News } from "./story";

let next = 0;
const news = (title: string, names: string[] = [], coming: News["coming"] = null): News => {
  next += 1;
  return { href: `https://a.test/${next}`, source: "A", title, summary: null, picture: null, at: 1_000_000_000 - next, topics: [], kind: kindOf(title) ?? "film", names, coming };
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

it("keeps to one show, newest first", () => {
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

it.each([
  ["Naruto", [
    ["Naruto's Creator May Have Just Teased Madara's Return as the New Manga's Villain"],
    ["Naruto Manga Returns To Weekly Shonen Jump In 2027", "Naruto Shadow Rising Manga Reveals 2027 Release in Weekly Shonen Jump"],
    ["Naruto Creator Confirms New Manga Will Reveal a Missing Piece of the Timeline"],
  ]],
  ["One Piece", [
    ["New One Piece Movie Will Reveal More God Valley Incident Secrets"],
    ["'One Piece Film: God Valley' Reveals Main Staff, Teaser Trailer for August 6 Opening", "ONE PIECE FILM GOD VALLEY Anime Movie Announces August 6, 2027 Release in Japan", "One Piece Film God Valley Reveals Teaser Trailer, August 6, 2027 Premiere"],
  ]],
  ["Black Clover", [
    ["Black Clover Season 2 Reveals First Look at Finale", "Black Clover Season 2 Confirms Finale Release Date With Special Trailer – Watch Now"],
    ["Black Clover Season 2 Reveals New Battle Trailer and Yami & Nacht Visual Ahead of Finale"],
  ]],
])("gives each thing that's new its own card: %s", (label, cards) => {
  const stories = cards.flat().map((title, i) => ({ ...news(title, [label]), source: `Site ${i}` }));
  expect(newsAbout(stories, { id: null, label }).map((card) => [card.news, ...card.also].map(({ title }) => title))).toEqual(cards);
});
