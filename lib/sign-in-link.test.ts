import { expect, it } from "vitest";
import { readLink, signInLink } from "./sign-in-link";

it("carries the address and the code after the #", () => {
  const sent = { email: "sam+anime&co@example.com", code: "012345" };
  const link = new URL(signInLink("https://anime.example/", sent));
  expect(link.origin + link.pathname + link.search).toBe("https://anime.example/sign-in");
  expect(readLink(link.hash)).toEqual(sent);
});

it("ignores anything else after the #", () => {
  for (const hash of ["", "#top", "#email=sam@example.com", "#email=sam@example.com&code=12", "#email=sam&code=123456"]) {
    expect(readLink(hash)).toBeNull();
  }
});
