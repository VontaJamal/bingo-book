import { afterEach, describe, expect, it, vi } from "vitest";
import { firstLook } from "./first-look";

/** What the script notes for a browser with these things saved. */
function look(saved: Record<string, unknown>, { hasAccounts = true, search = "" } = {}): Record<string, string> {
  const dataset: Record<string, string> = {};
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal("location", { search });
  vi.stubGlobal("localStorage", { getItem: (key: string) => (key in saved ? (typeof saved[key] === "string" ? saved[key] : JSON.stringify(saved[key])) : null) });
  new Function(firstLook(hasAccounts))();
  return dataset;
}

afterEach(() => vi.unstubAllGlobals());

describe("firstLook", () => {
  it("notes nothing for a visitor", () => expect(look({})).toEqual({}));

  it("notes what's on the watch list", () => {
    const watch = [{ id: 1, year: 1999, episode: 0 }, { id: 2, year: 2020 }];
    expect(look({ "watch-list": watch })).toEqual({ lists: "", watching: "1", wanted: "" });
  });

  it("doesn't count what isn't out yet as something to watch", () =>
    expect(look({ "watch-list": [{ id: 1, year: null }, { id: 2, year: 9999 }] })).toEqual({ lists: "" }));

  it("stops counting at 3", () => {
    const watch = [1, 2, 3, 4, 5].map((id) => ({ id, year: 2000, episode: 1 }));
    const board = { four: ["a", "b"], grades: { c: "S", d: "A" } };
    expect(look({ board, "watch-list": watch })).toMatchObject({ watching: "3", rows: "3" });
  });

  it("knows a member, and the owner of the list", () => {
    expect(look({ account: { isOwner: false } })).toEqual({ member: "" });
    expect(look({ account: { isOwner: true } })).toEqual({ member: "", lists: "", rows: "3" });
  });

  it("gives everyone the list without accounts", () => expect(look({}, { hasAccounts: false })).toEqual({ lists: "", rows: "3" }));

  it("knows when Discover opens somewhere else", () => {
    expect(look({}, { search: "?studio=MAPPA" })).toEqual({ elsewhere: "" });
    expect(look({}, { search: "?mark=seen" })).toEqual({ elsewhere: "" });
  });

  it("gets past anything unreadable", () => expect(look({ account: "{", board: "[]", "seen-anime": "7", "watch-list": "null" })).toEqual({}));
});
