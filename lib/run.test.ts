import { describe, expect, it } from "vitest";
import { back, hold, leaveOut, NEW_RUN, pass, toCome } from "./run";

const picked = ["One", "Two", "Three"];

describe("a grading run", () => {
  it("goes through every pick in order", () => {
    expect(toCome(NEW_RUN, picked)).toEqual(picked);
    // A grade takes a show off the ungraded list, and it stays on screen until it's passed.
    const graded = hold(NEW_RUN, "One");
    expect(toCome(graded, ["Two", "Three"])).toEqual(picked);
    expect(toCome(pass(graded, "One"), ["Two", "Three"])).toEqual(["Two", "Three"]);
  });

  it("doesn't bring a skipped show back", () => {
    const skipped = picked.reduce(pass, NEW_RUN);
    expect(toCome(skipped, picked)).toEqual([]);
    expect(skipped.past).toEqual(picked);
  });

  it("goes back one at a time and forward again in the same order", () => {
    let run = pass(pass(NEW_RUN, "One"), "Two"); // One was graded, Two skipped
    const ungraded = ["Two", "Three"];
    run = back(run, "Three");
    expect(toCome(run, ungraded)).toEqual(["Two", "Three"]);
    run = back(run, "Two");
    expect(toCome(run, ungraded)).toEqual(picked);
    expect(back(run, "One")).toEqual(run);
    expect(toCome(pass(run, "One"), ungraded)).toEqual(["Two", "Three"]);
  });

  it("leaves out a show that was picked by mistake", () => {
    const run = leaveOut(back(pass(NEW_RUN, "One"), "Two"), "One");
    expect(toCome(run, ["Two", "Three"])).toEqual(["Two", "Three"]);
  });
});
