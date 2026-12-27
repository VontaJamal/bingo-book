import { describe, expect, it } from "vitest";
import catalog from "../data/catalog.json";
import rows from "../data/rows.json";
import { clubPlace, isKey, meetingIn, newKey, readRequest, readReturn, readVideo, readZone, sayElsewhere, sayLength, sayMeeting, sayPace, toBox } from "./club";
import { ONE_SEASON } from "./one-season";

const NOW = Date.parse("2026-12-27T17:00:00Z");
const show = { id: 21234, title: "ERASED", cover: "https://s4.anilist.co/file/cover.jpg", color: "#f1a143", episodes: 12 };
const club = "BCDFGHJKMNPQRSTV";
const soon = "2027-01-03T01:00:00.000Z";

describe("what a browser can ask for", () => {
  it("starts a club", () => {
    expect(readRequest({ do: "start", name: "  Sunday \n crew ", show, meetsAt: soon, days: 7, isPublic: false, most: 20, video: "" }, NOW)).toEqual({ do: "start", name: "Sunday crew", show, meetsAt: soon, days: 7, isPublic: false, most: 20, video: "", zone: null });
  });
  it("needs a name, a show and a meeting that's still to come", () => {
    const whole = { do: "start", name: "Crew", show, meetsAt: soon, days: 7, isPublic: false, most: 20, video: "" };
    for (const wrong of [{ name: " " }, { name: "x".repeat(41) }, { show: null }, { meetsAt: "2026-12-27T16:00:00Z" }, { meetsAt: "2036-01-01T00:00:00Z" }, { meetsAt: "soon" }, { video: 3 }, { video: "a call" }, { days: 0 }, { days: 366 }, { days: 1.5 }, { isPublic: "yes" }, { most: 1 }, { most: 51 }, { most: "20" }]) {
      expect(readRequest({ ...whole, ...wrong }, NOW)).toBeNull();
    }
  });
  it("only takes pictures the site may load, and drops what it doesn't know", () => {
    expect(readRequest({ do: "wish", club, show: { ...show, cover: "https://example.com/x.jpg" } }, NOW)).toBeNull();
    expect(readRequest({ do: "wish", club, show: { ...show, color: "red;}", episodes: -2, more: 1 } }, NOW)).toEqual({ do: "wish", club, show: { ...show, color: null, episodes: null } });
  });
  it("keeps the lines of a take, without hidden characters", () => {
    expect(readRequest({ do: "take", club, round: club, text: " One\r\ntwo\u202E\u0007 " }, NOW)).toEqual({ do: "take", club, round: club, text: "One\ntwo" });
    expect(readRequest({ do: "take", club, round: club, text: "x".repeat(1001) }, NOW)).toBeNull();
  });
  it("refuses everything else", () => {
    for (const wrong of [null, "start", {}, { do: "leave" }, { do: "leave", club: "' OR 1=1" }, { do: "erase", club }, { do: "join", invite: "../x" }]) expect(readRequest(wrong, NOW)).toBeNull();
  });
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
  for (const wrong of ["https://example.com", "//example.com", "/club/join/../../x", `/club/join/${club}?x`, "/me", ["/club"], undefined]) expect(readReturn(wrong)).toBeNull();
});

it("only takes a video link that's a safe address", () => {
  expect(readVideo("https://meet.google.com/abc")).toBe("https://meet.google.com/abc");
  expect(readVideo(" zoom.us/j/123?pwd=x ")).toBe("https://zoom.us/j/123?pwd=x");
  expect(readVideo("")).toBe("");
  for (const wrong of ["My place", "couch", "javascript:alert(1)", "http://example.com", "https://a b.com", "https://bank.com@example.com/", 3]) expect(readVideo(wrong)).toBeNull();
});

it("keeps the time of a meeting when only the rest changes", () => {
  expect(readRequest({ do: "plan", club, meetsAt: null, isPublic: true, most: 20, video: "" }, NOW)).toEqual({ do: "plan", club, meetsAt: null, isPublic: true, most: 20, video: "" });
  expect(readRequest({ do: "plan", club, meetsAt: "x", isPublic: true, most: 20, video: "" }, NOW)).toBeNull();
});

it("says how much to watch each day", () => {
  const now = new Date(NOW);
  const inDays = (days: number) => new Date(NOW + days * 86_400_000);
  expect(sayPace(12, 0, inDays(7), now)).toBe("12 episodes to watch, 2 a day");
  expect(sayPace(12, 7, inDays(3), now)).toBe("5 episodes left, 2 a day");
  expect(sayPace(12, 11, inDays(3), now)).toBe("1 episode left");
  expect(sayPace(12, 3, inDays(0.5), now)).toBe("9 episodes left");
  for (const none of [sayPace(null, 0, inDays(7), now), sayPace(1, 0, inDays(7), now), sayPace(12, 12, inDays(7), now), sayPace(12, 0, inDays(-1), now)]) expect(none).toBeNull();
});

it("counts the days to a meeting, at the same time of day when the clocks change", () => {
  expect(toBox(meetingIn(10, "20:30", new Date(2027, 2, 10, 23)))).toBe("2027-03-20T20:30"); // Clocks change on March 14 in the US.
  expect(toBox(meetingIn(7, "08:05", new Date(2026, 11, 27)))).toBe("2027-01-03T08:05");
  expect([1, 7, 10, 14].map(sayLength)).toEqual(["1 day", "1 week", "10 days", "2 weeks"]);
});

it("always says which time zone a time is in", () => {
  const at = new Date("2027-01-04T01:00:00Z");
  const plain = (text: string | null) => text?.replace(/\s/g, " ");
  expect(plain(sayMeeting(at, "America/New_York"))).toBe("Sunday, January 3 at 8:00 PM ET");
  expect(plain(sayMeeting(at, "Europe/Berlin"))).toBe("Monday, January 4 at 2:00 AM Germany Time");
  expect(plain(sayElsewhere(at, "Europe/Berlin", "America/New_York"))).toBe("Monday 2:00 AM Germany Time");
  expect(sayElsewhere(at, "America/Toronto", "America/New_York")).toBeNull();
  expect(readZone("Europe/Berlin")).toBe("Europe/Berlin");
  for (const wrong of ["Mars/Base", "", 3, "+02:00", "x".repeat(65)]) expect(readZone(wrong)).toBeNull();
});

it("averages the club's grades, with Mt. Rushmore as an S+", () => {
  expect(clubPlace([])).toBeNull();
  expect(clubPlace([0, 1])).toBe(1);
  expect(clubPlace([0, 4, 8])).toBe(4);
});

it("suggests shows that are in the catalog and fit in a round", () => {
  const known = new Set([...Object.values(catalog).flatMap(({ anime }) => anime.map(({ id }) => id)), ...Object.values(rows.anime).map(({ id }) => id)]);
  for (const [id, episodes] of ONE_SEASON) {
    expect(known.has(id), `${id}`).toBe(true);
    expect(episodes).toBeLessThanOrEqual(13);
  }
});
