"use client";

import "./manga/manga.css";
import Link from "next/link";
import { createContext, useContext, useEffect, useId } from "react";
import { EMPTY_SHELF, INTO, type Into, type Side } from "../lib/shelf";
import { useAccount } from "./account";
import { readSaved, save, subscribe, useSaved } from "./saved";
import { useHere } from "./use-here";

/** Which side a part of the page is about. Everything is about anime unless something around it says otherwise. */
export const SideContext = createContext<Side>("anime");
export const useSide = (): Side => useContext(SideContext);

/** What the parts of the site that both sides share say, and where they lead. */
export const SIDES = {
  anime: { rankings: "/rankings", grade: "/grade", add: "/discover?mark=seen", addSays: "Add more you’ve seen", notDone: "I haven’t seen it", done: "Seen", one: "show", many: "shows" },
  manga: { rankings: "/manga", grade: "/manga/grade", add: "/manga/discover", addSays: "Add more you’ve read", notDone: "I haven’t read it", done: "Read", one: "manga", many: "manga" },
} as const satisfies Record<Side, Record<string, string>>;

/** A name for either side, and one for people into both. globals.css picks, so nothing changes once the page is up. */
export const ListName = ({ side }: { side: Side }) => <><span className="unless-both">{side === "manga" ? "Reading list" : "Watch list"}</span><span className="if-both">My list</span></>;

/** Words that depend on what someone is into. manga.css picks, so nothing changes once the page is up. */
export const ByInto = (words: Record<Into, string>) => <span className="by-into">{INTO.map((into) => <span key={into} data-for={into}>{words[into]}</span>)}</span>;

/** What they're into, or undefined when they never said. */
export const useInto = (): Into | undefined => useSaved().manga?.into;
export const setInto = (into: Into) => save({ manga: { ...(readSaved().manga ?? EMPTY_SHELF), into } });

/** What the watch list is called in a sentence. It holds manga too for someone into both. */
export const useListName = (): string => (useInto() === "both" ? "list" : "watch list");

/** Notes it on <html>, where globals.css looks for it. lib/first-look.ts does that before the page is drawn. */
export function IntoLook() {
  useEffect(() => {
    const look = () => {
      const { into, ever } = readSaved().manga ?? {};
      if (into) document.documentElement.dataset.into = into;
      else delete document.documentElement.dataset.into;
      if (ever) document.documentElement.dataset.ever = String(ever.length);
      else delete document.documentElement.dataset.ever;
    };
    look();
    return subscribe(look);
  }, []);
  return null;
}

/** The same page on the other side. */
const across = (here: string, isMember: boolean): Record<Side, string> =>
  here.endsWith("/discover") ? { anime: "/discover", manga: "/manga/discover" } : { anime: here !== "/manga" ? here : isMember ? "/" : "/rankings", manga: "/manga" };

/** The way to the other side, at the end of the title's line. manga.css only shows it to someone who's into both, or who found the manga side by themselves. */
export function OtherSide() {
  const isBoth = useInto() === "both";
  const here = useHere();
  const { isMember } = useAccount();
  const other: Side = here.startsWith("/manga") ? "anime" : "manga";
  return <Link className="other-side" href={across(here, isMember)[other]} transitionTypes={[`to-${other}`]}>{isBoth && here === "/manga" ? "See both" : `Go to ${other}`}</Link>;
}

const SAYS: Record<Into, string> = { anime: "Anime", manga: "Manga", both: "Both" };

/** Changes what they're into, in the account box and the settings. */
export function IntoPicker({ onPick }: { onPick: (into: Into) => void }) {
  // Both can be on the page, and each is a group of its own.
  const group = useId();
  const into = useInto() ?? "anime";
  return (
    <fieldset className="into">
      <legend>Show me</legend>
      {INTO.map((one) => (
        <label key={one}><input type="radio" name={group} checked={one === into} onChange={() => { setInto(one); onPick(one); }} /><span>{SAYS[one]}</span></label>
      ))}
    </fieldset>
  );
}
