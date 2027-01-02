import { expect, it } from "vitest";
import { sayViewers } from "./family";
import { friendsHref, readRequest } from "./friends";
import { readReturn } from "./return";

const key = "a".repeat(30) + "-_";

it("only reads what friends can do", () => {
  for (const ask of [{ do: "make" }, { do: "cancel" }, { do: "open", key }, { do: "finish", code: "012345" }, { do: "end", id: "1" }, { do: "stop", id: "1" }, { do: "allow", id: "1" }]) expect(readRequest(ask)).toEqual(ask);
  for (const wrong of [null, "make", {}, { do: "open", key: `${key}x` }, { do: "finish", code: "12345" }, { do: "finish", code: 123456 }, { do: "end" }, { do: "stop", id: "x".repeat(51) }]) expect(readRequest(wrong)).toBeNull();
});

it("sends someone back to a friend link and nowhere else", () => {
  expect(readReturn(friendsHref(key))).toBe(`/friends/${key}`);
  for (const wrong of [`//example.com/friends/${key}`, `/friends/${key}?x`, `/friends/../${key}`, [friendsHref(key)]]) expect(readReturn(wrong)).toBeNull();
});

it("says who can see a profile", () => {
  expect(sayViewers([], false)).toBe("you");
  expect(sayViewers([], true)).toBe("you and the friends you added");
  expect(sayViewers(["mom", "mom"], true)).toBe("you, your mom, and the friends you added");
});
