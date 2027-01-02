import { describe, expect, it } from "vitest";
import type { Saved } from "./saved-data";
import { clean, idsIn, isIn, labelFrom, toCover, UNTITLED } from "./titles";

const TITLES: Record<number, string> = { 1: "Cowboy Bebop", 20: "Naruto", 1735: "Naruto: Shippuden", 5: "Cowboy Bebop: The Movie" };
const titleOf = (id: number) => TITLES[id];
const cover = "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1-GCsPm7waJ4kS.png";
const typed = (id: number) => ({ id, title: "add me on example.com", cover, color: "#ff0000", year: 1998, isSequel: false });

describe("what others get to see of a collection", () => {
  const saved: Saved = {
    board: {
      four: ["anime-1", "anime-1735"], grades: {}, was: {},
      whole: { "anime-1735": { label: "Naruto", ids: [20, 1735], cover: { id: 20, title: "hi", large: cover, extraLarge: cover, color: "hi" } }, "anime-1": { label: "add me", ids: [1, 5], cover: null } },
      favorite: { name: "anime-1", why: "It’s the best." },
    },
    seen: [typed(1), { ...typed(1735), year: "hi" as unknown as number, cover: "https://s4.anilist.co/file/anilistcdn/user/avatar/large/b1.png", more: "hi" } as Saved["seen"][number]],
    watch: [{ ...typed(99), episode: 3 }],
    hidden: [typed(5)],
    manga: { four: ["manga-7"], grades: {}, was: {}, seen: [typed(7)] },
  };
  const seen = clean(saved, titleOf);

  it("has the catalog's titles, whatever the browser sent", () => {
    expect(seen.seen.map(({ title }) => title)).toEqual(["Cowboy Bebop", "Naruto: Shippuden"]);
    expect(seen.watch[0]).toMatchObject({ title: UNTITLED, episode: 3 });
    expect(JSON.stringify(seen)).not.toMatch(/add me|"hi"/);
  });
  it("says nothing about their manga", () => expect(seen.manga).toBeNull());
  it("only has pictures that are covers", () => {
    expect(seen.seen[1]?.cover).toBe("");
    expect(toCover(cover)).toBe(cover);
  });
  it("keeps a franchise's real name, and gives a made up one its own title", () => {
    expect(seen.board?.whole?.["anime-1735"]?.label).toBe("Naruto");
    expect(seen.board?.whole?.["anime-1"]?.label).toBe("Cowboy Bebop");
  });
  it("leaves the rest as it was", () => {
    expect(seen.board).toMatchObject({ four: saved.board?.four, favorite: { why: "It’s the best." } });
    expect(saved.seen[0]?.title).toBe("add me on example.com");
  });
  it("asks about what's shown first in front", () => {
    expect(idsIn(saved, titleOf).slice(0, 2)).toEqual([1, 1735]);
  });
});

it("takes a name only when it's in a title letter for letter", () => {
  expect(isIn("Road to Ninja: Naruto the Movie", "Naruto")).toBe(true);
  expect(isIn("ONE PIECE", "One Piece")).toBe(true);
  for (const wrong of ["Naru", "Naruto call me", "Naruto 🍆", "", " "]) expect(isIn("Naruto: Shippuden", wrong)).toBe(false);
  expect(labelFrom("call me", null, [20], titleOf)).toBe(UNTITLED);
});

it("keeps the covers of anime and manga, and no other picture", () => {
  for (const kind of ["anime", "manga"]) {
    const cover = `https://s4.anilist.co/file/anilistcdn/media/${kind}/cover/medium/bx30002-abc.jpg`;
    expect(toCover(cover)).toBe(cover);
  }
  for (const wrong of ["https://s4.anilist.co/file/anilistcdn/user/avatar/large/b1-abc.png", "https://example.com/media/manga/cover/medium/a.jpg", null]) expect(toCover(wrong)).toBe("");
});
