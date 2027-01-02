import { describe, expect, it } from "vitest";
import { clubPlace, countdownDays, daysLeft, endIn, fromBox, isKey, newKey, readRequest, readReturn, sayChapters, sayLength, sayPace, sayWhen, toBox } from "./club";

const NOW = Date.parse("2026-12-27T17:00:00Z");
const club = "BCDFGHJKMNPQRSTV";
const soon = "2027-01-03T01:00:00.000Z";

describe("what a browser can ask for", () => {
  const whole = { do: "start", name: "The Night Owls", isManga: false, show: 21234, isWhole: false, upTo: null, endsAt: soon, days: 7, most: null };
  it("starts a club", () => {
    expect(readRequest(whole, NOW)).toEqual(whole);
  });
  it("starts a manga club, up to a chapter or with all of it", () => {
    const manga = { ...whole, isManga: true, show: 30002, upTo: 20 };
    expect(readRequest(manga, NOW)).toEqual(manga);
    expect(readRequest({ ...manga, upTo: null }, NOW)).toEqual({ ...manga, upTo: null });
    for (const upTo of [0, -1, 1.5, "20", 10_000]) expect(readRequest({ ...manga, upTo }, NOW)).toBeNull();
  });
  it("takes a page from before there were manga clubs as anime", () => {
    const { isManga: _, upTo: __, ...old } = whole;
    expect(readRequest(old, NOW)).toEqual(whole);
  });
  it("needs a name, a show and a day that's still to come", () => {
    for (const wrong of [{ name: "" }, { name: null }, { show: null }, { show: 0 }, { show: "21234" }, { endsAt: "2026-12-27T16:00:00Z" }, { endsAt: "2036-01-01T00:00:00Z" }, { endsAt: "soon" }, { days: 0 }, { days: 366 }, { days: 1.5 }]) {
      expect(readRequest({ ...whole, ...wrong }, NOW)).toBeNull();
    }
  });
  it("only takes a show by its number, so nobody can give it words or a picture", () => {
    expect(readRequest({ do: "wish", club, show: { id: 21234, title: "Hello", cover: "https://example.com/x.jpg" } }, NOW)).toBeNull();
    expect(readRequest({ ...whole, title: "Hello", video: "https://example.com", isPublic: true }, NOW)).toEqual(whole);
  });
  it("keeps a club private unless it says how many people fit", () => {
    expect(readRequest({ ...whole, most: 20 }, NOW)).toEqual({ ...whole, most: 20 });
    expect(readRequest({ do: "edit", club, most: 20 }, NOW)).toEqual({ do: "edit", club, most: 20 });
    expect(readRequest({ do: "edit", club, most: null }, NOW)).toEqual({ do: "edit", club, most: null });
    expect(readRequest({ do: "edit", club, name: "Ours" }, NOW)).toEqual({ do: "edit", club, name: "Ours" });
    for (const most of [0, 1, 51, 2.5, "20", true]) {
      expect(readRequest({ ...whole, most }, NOW)).toBeNull();
      expect(readRequest({ do: "edit", club, most }, NOW)).toBeNull();
    }
  });
  it("can only ask with an invite or in a public club, never join", () => {
    expect(readRequest({ do: "ask publicly", club }, NOW)).toEqual({ do: "ask publicly", club });
    expect(readRequest({ do: "ask publicly", club: "x" }, NOW)).toBeNull();
    expect(readRequest({ do: "ask", invite: club }, NOW)).toEqual({ do: "ask", invite: club });
    expect(readRequest({ do: "join", invite: club }, NOW)).toBeNull();
    expect(readRequest({ do: "enter", club }, NOW)).toBeNull();
  });
  it("reports a take, a person or the club, for a reason from the list", () => {
    for (const what of [{ kind: "club" }, { kind: "person", handle: "mika" }, { kind: "take", round: club, handle: "mika" }]) expect(readRequest({ do: "report", club, why: "hate", what }, NOW)).toEqual({ do: "report", club, why: "hate", what });
    for (const what of [null, {}, { kind: "person" }, { kind: "take", handle: "mika" }, { kind: "site", handle: "mika" }]) expect(readRequest({ do: "report", club, why: "hate", what }, NOW)).toBeNull();
    for (const why of ["toString", "my own words", null]) expect(readRequest({ do: "report", club, why, what: { kind: "club" } }, NOW)).toBeNull();
  });
  it("answers someone with a yes or a no", () => {
    expect(readRequest({ do: "answer", club, handle: "mika", isYes: true }, NOW)).toEqual({ do: "answer", club, handle: "mika", isYes: true });
    expect(readRequest({ do: "answer", club, handle: "mika" }, NOW)).toBeNull();
    expect(readRequest({ do: "answer", club, isYes: true }, NOW)).toBeNull();
  });
  it("lets the date, the show and the picking change", () => {
    expect(readRequest({ do: "edit", club, endsAt: soon }, NOW)).toEqual({ do: "edit", club, endsAt: soon });
    expect(readRequest({ do: "edit", club, name: " Ours " }, NOW)).toEqual({ do: "edit", club, name: "Ours" });
    for (const wrong of [{}, { endsAt: null }, { name: "Ours", endsAt: "soon" }, { name: "", endsAt: soon }]) expect(readRequest({ do: "edit", club, ...wrong }, NOW)).toBeNull();
    expect(readRequest({ do: "end", club }, NOW)).toEqual({ do: "end", club });
    expect(readRequest({ do: "forget", club }, NOW)).toEqual({ do: "forget", club });
    expect(readRequest({ do: "swap", club, show: 21234 }, NOW)).toEqual({ do: "swap", club, show: 21234, isWhole: false, upTo: null });
    expect(readRequest({ do: "swap", club, show: 21234, isWhole: true }, NOW)).toEqual({ do: "swap", club, show: 21234, isWhole: true, upTo: null });
    expect(readRequest({ do: "picking", club, isOn: true }, NOW)).toEqual({ do: "picking", club, isOn: true });
    expect(readRequest({ do: "picking", club }, NOW)).toBeNull();
  });
  it("keeps the lines of a take, without hidden characters", () => {
    expect(readRequest({ do: "take", club, round: club, text: " One\r\ntwo\u202E\u0007 " }, NOW)).toEqual({ do: "take", club, round: club, text: "One\ntwo" });
    expect(readRequest({ do: "take", club, round: club, text: "x".repeat(5001) }, NOW)).toBeNull();
  });
  it("refuses everything else", () => {
    for (const wrong of [null, "start", {}, { do: "leave" }, { do: "leave", club: "' OR 1=1" }, { do: "erase", club }, { do: "ask", invite: "../x" }, { do: "take down", club, round: club }]) expect(readRequest(wrong, NOW)).toBeNull();
  });
});

it("lets people call a club anything that fits on one line", () => {
  const nameOf = (name: unknown) => { const read = readRequest({ do: "start", name, show: 1, endsAt: new Date(NOW + 86_400_000).toISOString(), days: 7 }, NOW); return read?.do === "start" ? read.name : null; };
  expect(nameOf("  Theo’s\n 3 a.m.\u202E club 🍜 ")).toBe("Theo’s 3 a.m. club 🍜");
  expect(nameOf("夜ふかしクラブ")).toBe("夜ふかしクラブ");
  expect(nameOf("x".repeat(40))).toHaveLength(40);
  for (const wrong of ["", " \u0007 ", "x".repeat(41), 7, undefined]) expect(nameOf(wrong)).toBeNull();
});

it("makes keys that can't be guessed", () => {
  const keys = new Set(Array.from({ length: 500 }, newKey));
  expect(keys.size).toBe(500);
  expect([...keys].every(isKey)).toBe(true);
});

it("only sends people back to a club after signing in", () => {
  expect(readReturn(`/club/join/${club}`)).toBe(`/club/join/${club}`);
  expect(readReturn(`/club/${club}`)).toBe(`/club/${club}`);
  expect(readReturn("/club")).toBe("/club");
  expect(readReturn("/club/new")).toBe("/club/new");
  expect(readReturn("/club/find")).toBe("/club/find");
  expect(readReturn(`/club/public/${club}`)).toBe(`/club/public/${club}`);
  for (const wrong of ["https://example.com", "//example.com", "/club/join/../../x", `/club/join/${club}?x`, "/me", ["/club"], undefined]) expect(readReturn(wrong)).toBeNull();
});

it("says how much to watch each day", () => {
  const now = new Date(NOW);
  const inDays = (days: number) => new Date(NOW + days * 86_400_000);
  expect(sayPace(12, 0, inDays(7), now)).toBe("12 episodes to watch, 2 a day");
  expect(sayPace(12, 7, inDays(3), now)).toBe("5 episodes left, 2 a day");
  expect(sayPace(12, 11, inDays(3), now)).toBe("1 episode left");
  expect(sayPace(12, 3, inDays(0.5), now)).toBe("9 episodes left");
  expect(sayPace(20, 0, inDays(7), now, true)).toBe("20 chapters to read, 3 a day");
  expect(sayPace(20, 15, inDays(1), now, true)).toBe("5 chapters left");
  expect([sayChapters("Berserk", 20), sayChapters("Berserk", null)]).toEqual(["Berserk, up to chapter 20", "Berserk"]);
  for (const none of [sayPace(null, 0, inDays(7), now), sayPace(1, 0, inDays(7), now), sayPace(12, 12, inDays(7), now), sayPace(12, 0, inDays(-1), now)]) expect(none).toBeNull();
});

it("ends at the end of a day, also when the clocks change", () => {
  expect(endIn(10, new Date(2027, 2, 10, 23))).toEqual(new Date(2027, 2, 20, 23, 59)); // Clocks change on March 14 in the US.
  expect(toBox(endIn(7, new Date(2026, 11, 27)))).toBe("2027-01-03");
  expect(fromBox("2027-01-03")).toEqual(new Date(2027, 0, 3, 23, 59));
  expect([1, 7, 10, 14].map(sayLength)).toEqual(["1 day", "1 week", "10 days", "2 weeks"]);
});

it("always says which time zone a time is in", () => {
  const at = new Date("2027-01-04T04:59:00Z");
  const plain = (text: string) => text.replace(/\s/g, " ");
  expect(plain(sayWhen(at, "America/New_York"))).toBe("Sunday, January 3 at 11:59 PM ET");
  expect(plain(sayWhen(at, "Europe/Berlin"))).toBe("Monday, January 4 at 5:59 AM Germany Time");
});

it("averages the club's grades, with Mt. Rushmore as an S+", () => {
  expect(clubPlace([])).toBeNull();
  expect(clubPlace([0, 1])).toBe(1);
  expect(clubPlace([0, 4, 8])).toBe(4);
});

it("counts down by the calendar, not by the hour", () => {
  const last = new Date(2027, 2, 15, 23, 59);
  expect(daysLeft(last, new Date(2027, 2, 15, 0, 1))).toBe(0);
  expect(daysLeft(last, new Date(2027, 2, 14, 23, 58))).toBe(1);
  expect(daysLeft(last, new Date(2027, 2, 13, 12))).toBe(2); // Clocks change on March 14 in the US.
});

it("draws up to seven days, with today and the last one always in it", () => {
  const strip = (start: number, now: number, end: number) => countdownDays(new Date(2027, 0, start, 15), new Date(2027, 0, end, 23, 59), new Date(2027, 0, now, 9)).map((one) => (one ? `${one.day.getDate()} ${one.is}` : "more"));
  expect(strip(1, 3, 21)).toEqual(["2 gone", "3 today", "4 ahead", "5 ahead", "6 ahead", "more", "21 last"]);
  expect(strip(3, 3, 9)).toEqual(["3 today", "4 ahead", "5 ahead", "6 ahead", "7 ahead", "8 ahead", "9 last"]);
  expect(strip(1, 9, 10)).toEqual(["4 gone", "5 gone", "6 gone", "7 gone", "8 gone", "9 today", "10 last"]);
  expect(strip(8, 9, 9)).toEqual(["8 gone", "9 last"]);
});
