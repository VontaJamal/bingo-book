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
    ["Pokemon Anime Gets New Arc", "Pokémon"],
    ["Bleach TYBW Final Cour Premieres", "Bleach"],
    ["Naruto Manga Returns To Weekly Shonen Jump In 2027", "Naruto"],
  ])("%s", (title, label) => expect(about(title, [label])).toEqual([label]));

  it.each([
    ["Monster Hunter Gets New Game", "Monster"],
    ["Tank Chair Gets Another Season in 2027", "Another"],
    ["How to Bleach Your Hair for a Cosplay", "Bleach"],
    ["Onepiece Swimsuits", "One Piece"],
    ["K-On! Turns 17", "K: Missing Kings"],
    ["86 New Anime Next Season", "86"],
  ])("not %s", (title, label) => expect(about(title, [label])).toEqual([]));

  it("goes by what a story is filed under", () => {
    expect(about("A New Season Is Coming", ["Another", "Monster", "Naruto"], ["News", "another", "Monster"])).toEqual(["Another", "Monster"]);
  });
});
