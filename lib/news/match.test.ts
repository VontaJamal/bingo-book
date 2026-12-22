import { describe, expect, it } from "vitest";
import { nameAll, showsIn } from "./match";

const about = (title: string, labels: string[], topics: string[] = []) =>
  showsIn({ title, topics }, nameAll(labels.map((label) => ({ label })))).map(({ label }) => label);

describe("showsIn", () => {
  it.each([
    ["One Piece Reveals Official Birthdays for Xebec", "One Piece"],
    ["Kaiju No. 8 Reveals First Look at New Movie Return", "Kaiju No. 8"],
    ["Demon Slayer Crew McDonald’s Toys Revealed", "Demon Slayer: Kimetsu no Yaiba"],
    ["JoJo’s Bizarre Adventure Announces 40th Anniversary Projects", "JoJo's Bizarre Adventure"],
    ["Hunter × Hunter Stage Play Reveals 8 New Visuals", "Hunter x Hunter"],
    ["'Dandadan' Gets Movie in 2028", "Dandadan Season 2"],
    ["'Dandadan' Gets Movie in 2028", "DAN DA DAN"],
    ["'Haikyuu!! Bakemono-tachi no Iku Tokoro' Reveals Cast Pair, Teaser Promo", "HAIKYU!!"],
    ["Spy×Family Anime Reveals Season 4 October 2027 Debut", "SPY x FAMILY"],
    ["Pokemon Anime Gets New Arc", "Pokémon"],
    ["BLEACH High School Spin-Off Launches", "Bleach"],
    ["Attack on Titan’s Live-Action Movie Revived After 8 Years", "Attack on Titan"],
    ["Hell's Paradise Season 3 Announced", "Hell’s Paradise"],
    ["'Boku no Hero Academia' Gets New Movie", "My Hero Academia"],
    ["Seven Deadly Sins Creator Starts New Manga", "The Seven Deadly Sins"],
    ["Monster Creator Naoki Urasawa Gets Exhibition", "Monster"],
    ["Naruto Manga Returns To Weekly Shonen Jump In 2027", "Naruto"],
  ])("%s", (title, label) => expect(about(title, [label])).toEqual([label]));

  it.each([
    ["Solo Leveling: Beyond the System Reveals Trailer", "Solo Leveling Season 2: Arise from the Shadow"],
    ["Infinity Castle Part 2 Gets Release Date", "Demon Slayer: Kimetsu no Yaiba"],
    ["One Piece Film God Valley Opens in Japan", "One Piece"],
    ["Naruto Shadow Rising Manga Reveals 2027 Release", "Naruto: Shippuden"],
  ])("new in a franchise: %s", (title, label) => expect(about(title, [label])).toEqual([label]));

  it.each([
    ["Monster Hunter Gets New Game", "Monster"],
    ["Tank Chair Gets Another Season in 2027", "Another"],
    ["Haikyu!! Where Monsters Go Special Anime New Trailer Revealed", "MONSTERS: 103 Mercies Dragon Damnation"],
    ["Onepiece Swimsuits", "One Piece"],
    ["K-On! Turns 17", "K: Missing Kings"],
    ["86 New Anime Next Season", "86"],
  ])("not %s", (title, label) => expect(about(title, [label])).toEqual([]));

  it.each([
    ["Naruto's New Manga Return Is Taking One of Jujutsu Kaisen's Best Sequel Ideas", ["Naruto"]],
    ["Naruto's New Live-Action Movie Needs to Avoid Dragon Ball's Biggest Mistake", ["Naruto"]],
    ["New Manga for Fans of Dragon Ball Launches", []],
    ["Dragon Ball Studio Reveals First Look Trailer for New Shonen Jump Anime", []],
    ["Shakespeare’s Hamlet Is Getting a Dark Animated Film From Naruto Studio", []],
    ["Naruto and Dragon Ball Get a New Trailer", ["Naruto", "Dragon Ball"]],
    ["Dragon Ball's Biggest Movie Gets a Trailer", ["Dragon Ball"]],
  ])("leaves out a show that's only brought up: %s", (title, labels) => {
    const shows = ["Naruto", "Dragon Ball", "Jujutsu Kaisen"];
    expect(about(title, shows, labels.length < 2 ? shows.filter((show) => title.includes(show)) : [])).toEqual(labels);
  });

  it("goes by what a story is filed under", () => {
    expect(about("A New Season Is Coming", ["Another", "Monster", "Naruto"], ["News", "another", "Monster"])).toEqual(["Another", "Monster"]);
  });
});
