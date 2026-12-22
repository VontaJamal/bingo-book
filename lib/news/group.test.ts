import { expect, it } from "vitest";
import { group } from "./group";
import { kindOf } from "./kind";
import type { News } from "./story";

let next = 0;
const news = (title: string, source: string, picture: string | null = null): News => {
  next += 1;
  return { href: `https://a.test/${next}`, source, title, summary: null, picture, at: 1_000_000_000 - next, topics: [], kind: kindOf(title) ?? "film", names: [], coming: null };
};
const titles = (stories: News[], about: string[] = []) => group(stories, ({ title }) => about.filter((name) => title.toLowerCase().includes(name.toLowerCase()))).map((card) => [card.news.title, ...card.also.map(({ title }) => title)]);

it("puts the same news on one card, with a picture when a site has one", () => {
  const stories = [
    news("One Piece Film God Valley Opens in Japan on August 6, 2027", "A"),
    news("'One Piece Film: God Valley' Reveals Main Staff, Teaser Trailer for August 6 Opening", "B", "https://a.test/pic"),
    news("One Piece Film God Valley Reveals Teaser Trailer, August 6, 2027 Premiere", "C"),
  ];
  const [card, ...others] = group(stories, () => []);
  expect(others).toEqual([]);
  expect(card?.news.source).toBe("B");
  expect(card?.also.map(({ source }) => source)).toEqual(["A", "C"]);
});

it("keeps different news about one show apart", () => {
  const stories = [
    news("One Piece Film God Valley Reveals Teaser Trailer", "A"),
    news("One Piece Film Red Returns to Theaters", "A"),
    news("New One Piece Manga Starts in Spring", "A"),
  ];
  expect(titles(stories, ["One Piece"])).toHaveLength(3);
});

it("doesn't mix shows whose headlines are worded alike", () => {
  expect(titles([news("Tank Chair Gets Second Season in 2027", "A"), news("Witch Watch Gets Second Season in 2027", "B")])).toHaveLength(2);
});

it("doesn't put two live-action series on one card", () => {
  const stories = [
    news("Live-Action 'The Long Summer of August 31' Series' Teaser Unveils More Cast", "A"),
    news("Attack on Titan’s Live-Action Movie Revived After 8 Years With Oscar-Nominated Director", "B"),
  ];
  expect(titles(stories, ["Attack on Titan"])).toHaveLength(2);
});

it("puts a vague headline with the ones about the same show", () => {
  const stories = [
    news("New One Piece Movie Confirms Release Date With First Look Trailer – Watch Now", "A"),
    news("'One Piece Film: God Valley' Reveals Main Staff, Teaser Trailer for August 6 Opening", "B"),
  ];
  expect(titles(stories, ["One Piece"])).toHaveLength(1);
});

it("puts everything about an anime that isn't out yet on one card", () => {
  const anime = { id: 7, title: "Kagurabachi", cover: "", color: null, year: 2027, isSequel: false };
  const stories = [
    news("Kagurabachi Confirms Anime Release Date With First Look at Its Biggest Villain – Watch New Trailer", "A"),
    news("Kagurabachi Anime Reveals Release Date, Trailer & Sojo’s Voice Actor", "B"),
  ].map((story) => ({ ...story, coming: { anime, genres: [] } }));
  expect(titles(stories, ["Kagurabachi"])).toHaveLength(1);
});

it.each([
  ["Naruto", [
    "Naruto Shadow Rising Reveals First Story Details for Original Creator’s Manga Return",
    "Naruto Creator Confirms New Manga Will Reveal a Missing Piece of the Timeline",
    "Naruto Officially Returning in 2027 With New Manga From Original Creator – Watch Trailer",
    "Naruto Manga Returns To Weekly Shonen Jump In 2027",
  ]],
  ["My Hero Academia", [
    "My Hero Academia to Return in New Movie With Missing Story From Original Creator",
    "My Hero Academia Gets New Movie Telling The Story Of Deku Losing One For All",
    "Fifth 'Boku no Hero Academia' Anime Movie Announced",
  ]],
])("puts all the ways to say it on one card: %s", (show, headlines) => {
  expect(group(headlines.map((title, i) => news(title, `Site ${i}`)), () => [show])).toHaveLength(1);
});
