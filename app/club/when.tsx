"use client";

import { sayWhen } from "../../lib/club";
import { useIsHere } from "../use-is-here";

/** The day to be done, in the time where someone is and with the name of their time zone. Only their browser knows that, so it keeps its room until then. */
export function When({ at }: { at: string }) {
  const isHere = useIsHere();
  return <time dateTime={at}>{isHere ? sayWhen(new Date(at)) : "\u00a0"}</time>;
}
