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
  news("Naruto Manga Returns To Weekly Shonen Jump In 2027", ["Naruto"]),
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
