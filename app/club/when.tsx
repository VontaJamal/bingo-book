"use client";

import { sayWhen } from "../../lib/club";
import { useIsHere } from "../use-is-here";

/** The day to be done, in the time where someone is and with the name of their time zone. Only their browser knows that, so it keeps its room until then. */
export function When({ at }: { at: string }) {
  const isHere = useIsHere();
  return <time dateTime={at}>{isHere ? sayWhen(new Date(at)) : "\u00a0"}</time>;
}

const sayDay = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** A day that's behind them, by the calendar where someone is. */
export function Day({ at }: { at: string }) {
  const isHere = useIsHere();
  return <time dateTime={at}>{isHere ? sayDay(at) : "\u00a0"}</time>;
}
