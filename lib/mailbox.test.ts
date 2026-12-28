import { expect, it } from "vitest";
import services from "../data/throwaway-emails.json";
import { isFrom, mailboxOf } from "./mailbox";

it("finds the mailbox behind an address", () => {
  for (const email of ["kim@gmail.com", "K.im+anime@gmail.com", "kim+a+b@googlemail.com"]) expect(mailboxOf(email)).toBe("kim@gmail.com");
  expect(mailboxOf("Kim+anime@example.com")).toBe("kim@example.com");
  // Only Gmail ignores dots.
  expect(mailboxOf("k.im@example.com")).toBe("k.im@example.com");
  expect(mailboxOf("+1555@example.com")).toBe("+1555@example.com");
});

it("knows throwaway addresses, and lets the usual and the hidden ones be", () => {
  const list = new Set(services);
  for (const email of ["a@mailinator.com", "a@Guerrillamail.com", "a@inbox.mailinator.com"]) expect(isFrom(email, list)).toBe(true);
  for (const domain of ["gmail.com", "icloud.com", "privaterelay.appleid.com", "outlook.com", "hotmail.com", "yahoo.com", "proton.me", "duck.com", "mozmail.com", "aol.com", "gmx.de", "mailinator.example.com"]) {
    expect(isFrom(`a@${domain}`, list), domain).toBe(false);
  }
});
