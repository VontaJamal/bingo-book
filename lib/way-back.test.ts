import { expect, it } from "vitest";
import { addressOf, isShow, placeOf } from "./way-back";

const at = (path: string) => new URL(path, "https://example.com");

it.each([
  ["/rankings#One%20Piece", "your rankings"], ["/discover", "Discover"], ["/discover?studio=WIT+STUDIO", "WIT STUDIO"], ["/discover?show=hidden", "hidden shows"],
  ["/watch", "your watch list"], ["/village?anime=20", "the Village"], ["/news", "the news"], ["/me", "your profile"], ["/settings", "your settings"], ["/village/yours?group=1", "your village"], ["/u/mika", "their rankings"],
  ["/anime?id=20", "the last show"], ["/welcome", "the last page"], ["/sign-in", null],
])("calls %s %j", (path, label) => expect(placeOf(at(path))).toBe(label));

it("uses the name a page gave itself, however someone got there", () => {
  const named = { "/u/mika": "Mika’s rankings", "/anime?id=20": "Naruto" };
  expect(placeOf(at("/u/mika"), named)).toBe("Mika’s rankings");
  expect(placeOf(at("/anime?id=20&from=village"), named)).toBe("Naruto");
});

it("tells a show's page from the rest", () => {
  expect(["/anime?id=1", "/show/naruto", "/rankings", "/shows"].map((path) => isShow(at(path)))).toEqual([true, true, false, false]);
  expect(addressOf(at("/anime?id=20&from=studio%3AMAPPA"))).toBe("/anime?id=20");
});
