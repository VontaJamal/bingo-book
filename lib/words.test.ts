import { describe, expect, it } from "vitest";
import catalog from "../data/catalog.json";
import rows from "../data/rows.json";
import seasons from "../data/seasons.json";
import facts from "../data/shows.json";
import { EMPTY } from "./board";
import { NOTHING, type Saved } from "./saved-data";
import type { SavedSeason } from "./seasons";
import { ADVICE, problemIn, withFineWhy } from "./words";

describe("words other people read", () => {
  it.each([
    ["what a nigger", "slur"], ["xXn1gg3rXx", "slur"], ["N i g g a", "slur"], ["niiiggggaaa", "slur"], ["f.a.g.g.o.t", "slur"], ["fаggot", "slur"], ["ni\u200Bgger", "slur"],
    ["The MC is retarded", "slur"], ["Heil  Hitler", "slur"], ["1488", "slur"],
    ["better than porn", "sexual"], ["P0RN", "sexual"], ["suck my dick", "sexual"], ["send nudes", "sexual"],
    ["kys", "threat"], ["Kill yourself if you disagree", "threat"], ["I’ll kill you", "threat"], ["I'm gonna fucking shoot you", "threat"], ["hope you all die", "threat"],
    ["https://example.com", "contact"], ["see example.com", "contact"], ["discord.gg/abc", "contact"], ["example.shop/deal", "contact"], ["example dot com", "contact"],
    ["mika@example.org", "contact"], ["I'm @mika_99", "contact"], ["add me on snap", "contact"], ["dm me", "contact"], ["my discord is mika", "contact"], ["insta: mika", "contact"],
    ["call 919-555-0123", "contact"], ["(919) 555 0123", "contact"], ["+44 20 7946 0123", "contact"],
  ])("refuses %s", (text, problem) => expect(problemIn(text)).toBe(problem));

  it.each([
    "This shit is fucking peak, best damn show ever", "Goku would kill Naruto", "The ending killed me", "I'd kill for a season 3", "Made me want to die laughing", "This will kill you emotionally",
    "He sniggered", "A trip to Niger and Nigeria", "Fire retardant", "Raccoon Dog", "Dick Grayson", "Scunthorpe", "Peak fiction.Live it", "Dr.STONE", "Re:Zero and Steins;Gate", "Ghost in the Shell: S.A.C.",
    "Watched in 1999 2003 2011, 1000/10", "Follow me everywhere, these characters do", "The discord between the brothers", "It handles rape and suicide with care", "I’ll beat your high score", "10/10 @ midnight",
    "Mika", "Kenji", "Lucía", "Dmitri", "김민준", "さくら", "Van Dyke", "Dickson", "Shiitake", "Pornthip", "Tae",
  ])("lets %s through", (text) => expect(problemIn(text)).toBeNull());

  it("lets every title through", () => {
    const titles = [
      ...Object.keys(facts), ...Object.values(facts).flatMap(({ related }) => related.map(({ title }) => title)),
      ...(seasons as unknown as SavedSeason[][]).flat().map(([, title]) => title),
      ...Object.values(rows.anime).map(({ title }) => title),
      ...Object.values(catalog).flatMap(({ anime }) => anime.map(({ title }) => title)),
    ];
    expect(titles.length).toBeGreaterThan(1000);
    expect(titles.filter(problemIn)).toEqual([]);
  });

  it("never repeats the word, and its advice would pass", () => {
    for (const advice of Object.values(ADVICE)) expect(problemIn(advice)).toBeNull();
  });
});

describe("what the server keeps", () => {
  const saved = (why: string): Saved => ({ ...NOTHING, board: { ...EMPTY, grades: { "anime-1": "A" }, favorite: { name: "anime-1", why } } });

  it("leaves out a reason with a problem, and saves the rest", () => {
    expect(withFineWhy(saved("add me on snap"), saved("It’s the best."))).toEqual({ ...NOTHING, board: { ...EMPTY, grades: { "anime-1": "A" }, favorite: { name: "anime-1" } } });
    expect(withFineWhy(saved("kys"), null).board?.favorite).toEqual({ name: "anime-1" });
  });
  it("doesn't touch one that was there already, or one that's fine", () => {
    for (const [now, had] of [[saved("kys"), saved("kys")], [saved("Peak."), null], [NOTHING, saved("kys")]] as const) expect(withFineWhy(now, had)).toBe(now);
  });
});
