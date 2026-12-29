import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ClubPage, ClubShow, Member } from "../../../lib/club";
import { GRADES } from "../../../lib/rankings";
import { nameOf, SHOWS, START } from "../../../lib/shows";
import { syncNow, useAccount } from "../../account";
import { useCollection } from "../../collection";
import { useIsHere } from "../../use-is-here";

/** Where someone has a show themselves, from what's in this browser, so it moves the moment they tap. */
export function useMine(show: ClubShow, isChecking = false) {
  const collection = useCollection(SHOWS, START);
  const { find, board, episodeOf } = collection;
  const isHere = useIsHere();
  const { status } = useAccount();
  const name = find(show.id)?.name ?? nameOf(show.id);
  const grade = board.grades[name];
  const place = board.four.includes(name) ? 0 : grade ? GRADES.indexOf(grade) + 1 : null;
  const episode = episodeOf(show.id) ?? null;
  const isDone = !!find(show.id) || place !== null || (show.episodes !== null && episode !== null && episode >= show.episodes);
  const isReady = isHere && status === "in";
  /** A member the way things are right now. Taking their own grade back hides everyone else's grades and takes again. */
  const live = (member: Member): Member =>
    !isReady ? member : member.isMe ? { ...member, place, hasGrade: place !== null } : place === null ? { ...member, place: null, take: isChecking ? member.take : null } : member;
  return { collection, name, place, episode, isDone, isReady, live };
}

/** The server only hands out everyone's grades after someone's own is there. So once they grade, that's sent first and then the page asks again. */
export function useReveal({ round: { show }, hasGraded }: ClubPage) {
  const router = useRouter();
  const { place, isReady } = useMine(show);
  const { isBehind } = useAccount();
  const isOff = isReady && (place !== null) !== hasGraded;
  useEffect(() => {
    if (!isOff || isBehind) return;
    let isGone = false;
    void syncNow().then((worked) => { if (worked && !isGone) router.refresh(); });
    return () => { isGone = true; };
  }, [isOff, isBehind, router]);
}
