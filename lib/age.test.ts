import { expect, it } from "vitest";
import { ageCookie, answerFor, toAnswer } from "./age";

it("lets in who's 13 or older", () => {
  expect(["12", "13", " 40 "].map(answerFor)).toEqual(["under", "ok", "ok"]);
});

it("asks again when it isn't an age", () => {
  expect(["", "0", "121", "-5", "12.5", "teen"].map(answerFor)).toEqual([null, null, null, null, null, null]);
});

it("keeps only the answer, never the age", () => {
  expect(ageCookie("ok", true)).toBe("age=ok; Path=/; Max-Age=3600; SameSite=Lax; Secure");
  expect(ageCookie("under", false)).toBe("age=under; Path=/; Max-Age=86400; SameSite=Lax");
  expect(["ok", "under", "13", undefined].map(toAnswer)).toEqual(["ok", "under", null, null]);
});
