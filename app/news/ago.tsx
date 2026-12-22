import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const UNITS = [["day", 1440], ["hour", 60], ["minute", 1]] as const;
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

function sayAgo(at: number, now: number): string {
  const minutes = Math.floor((now - at) / MINUTE);
  for (const [unit, size] of UNITS) if (minutes >= size) return relative.format(-Math.floor(minutes / size), unit);
  return "just now";
}

const subscribe = (listener: () => void) => {
  const timer = setInterval(listener, MINUTE);
  return () => clearInterval(timer);
};
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

/** How long ago something came out. The page is made ahead of time, so until it runs in a browser it says the date. */
export function Ago({ at }: { at: number }) {
  const now = useSyncExternalStore(subscribe, thisMinute, () => null);
  return <time dateTime={new Date(at).toISOString()}>{now === null ? date.format(at) : sayAgo(at, now)}</time>;
}
