"use client";

import { sayMeeting } from "../../lib/club";
import { useIsHere } from "../use-is-here";

/** When a club meets, in the time where someone is and with the name of their time zone. Only their browser knows that, so it keeps its room until then. */
export function When({ at, isMine = false }: { at: string; isMine?: boolean }) {
  const isHere = useIsHere();
  return <time dateTime={at}>{isHere ? `${sayMeeting(new Date(at))}${isMine ? ", your time" : ""}` : "\u00a0"}</time>;
}
