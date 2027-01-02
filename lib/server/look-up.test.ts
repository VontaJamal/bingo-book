import { beforeEach, expect, it, vi } from "vitest";

const isWithin = vi.fn(async () => true);
const handleFor = vi.fn(async (code: string) => (code === "K7M2Q" ? "mika" : null));
vi.mock("./guard", () => ({ askerOf: () => "someone", isWithin }));
vi.mock("./village", () => ({ handleFor }));
const { lookUp } = await import("./look-up");
const ask = (typed: string) => lookUp(typed, new Headers(), undefined);

beforeEach(() => vi.clearAllMocks());

it("finds who an ID belongs to, however it was typed", async () => {
  expect(await ask("id: k7m-2q")).toEqual({ handle: "mika" });
});

it("says why an ID doesn't open a profile", async () => {
  expect(await ask("B2B2B")).toEqual({ problem: expect.stringContaining("didn’t open a profile") });
  expect(await ask("Mika")).toEqual({ problem: expect.stringContaining("5 letters and numbers") });
});

it("doesn't look anything up after too many tries", async () => {
  isWithin.mockResolvedValueOnce(false);
  expect(await ask("K7M2Q")).toEqual({ problem: expect.stringContaining("a lot of IDs") });
  expect(handleFor).not.toHaveBeenCalled();
});
