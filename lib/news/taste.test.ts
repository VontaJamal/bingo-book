import { expect, it } from "vitest";
import { reasons, suits, tasteOf } from "./taste";
import { type NamedUpcoming, upcomingIn } from "./upcoming";

const FIGHTS = [["Action", "Fantasy"], ["Action", "Adventure", "Fantasy"], ["Action", "Drama"], ["Action", "Comedy", "Drama"]];

it("tells what someone might like from what they grade highly", () => {
  const taste = tasteOf(FIGHTS);
  expect(suits(taste, ["Action", "Drama", "Fantasy"])).toBe(true); // Kagurabachi
  expect(suits(taste, ["Music", "Romance"])).toBe(false);
  expect(suits(taste, [])).toBe(false);
  expect(reasons(taste, ["Drama", "Action", "Fantasy"])).toEqual(["Action", "Drama"]);
});

it("leaves nothing out before it knows someone", () => {
  expect(suits(tasteOf([["Action"]]), ["Romance"])).toBe(true);
});

it("finds upcoming anime in headlines", () => {
  const one = (...titles: string[]): NamedUpcoming => ({ titles, genres: [], anime: { id: titles[0]?.length ?? 0, title: titles[0] ?? "", cover: "", color: null, year: null, isSequel: false } });
  const coming = [one("Kagurabachi", "KGB"), one("Bless"), one("Ghost of Tsushima: Legends"), one("ghost – end of night")];
  const find = (title: string) => upcomingIn({ title }, coming)?.anime.title;
  expect(find("'Kagurabachi' Reveals Additional Staff, First Promo")).toBe("Kagurabachi");
  expect(find("Ghost of Tsushima Legends Anime Drops Trailer")).toBe("Ghost of Tsushima: Legends");
  expect(find("New Trailer Will Bless Fans")).toBeUndefined();
  expect(find("Holy Ghost Anime Gets Trailer")).toBeUndefined();
});
