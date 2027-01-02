import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ClubPage, ClubShow, Member } from "../../../lib/club";
import { GRADES } from "../../../lib/rankings";
import { nameOf, SHOWS, START } from "../../../lib/shows";
import type { Grade } from "../../../lib/rankings";
import { mangaName } from "../../../lib/shelf";
import { syncNow, useAccount } from "../../account";
import { useCollection } from "../../collection";
import { useMangaCollection } from "../../manga/collection";
import { outIn, toAnime as seasonAsAnime, countThrough, firstAfter, type Spot } from "../../../lib/seasons";
import { useIsHere } from "../../use-is-here";
import { showOf, useSeasons } from "../../use-seasons";
import { toAnime } from "../pick-show";

type Lists = Pick<ReturnType<typeof useCollection>, "find" | "episodeOf" | "spotIn" | "setSpot" | "setEpisode" | "setStatus" | "startWatching">;

/** How far someone is with what the club watches, and how to go on. With every season, the first episode of the next one comes after the last of this one. */
export function stepsIn(show: ClubShow, lists: Lists) {
  const { find, episodeOf, spotIn, setSpot, setEpisode, setStatus, startWatching } = lists;
  const seasoned = show.isWhole ? showOf(show.id) : undefined;
  if (!seasoned) {
    const episode = episodeOf(show.id) ?? null;
    const isAtEnd = show.episodes !== null && episode !== null && episode >= show.episodes;
    return {
      episode, watched: episode ?? 0, season: null, seasoned,
      isSeen: !!find(show.id) || isAtEnd,
      next: episode === null || isAtEnd || show.episodes === 1 ? null : { says: `episode ${episode + 1}`, go: () => { setEpisode(show.id, episode + 1); return () => setEpisode(show.id, episode); } },
      start: () => startWatching(toAnime(show)),
      finish: () => setStatus([toAnime(show)], "seen"),
    };
  }
  const out = outIn(seasoned);
  const spot = spotIn(seasoned);
  const isAtEnd = (at: Spot) => at.season.episodes !== null && at.episode >= at.season.episodes;
  const after = spot && (isAtEnd(spot) ? firstAfter(seasoned, spot.season.id) : { season: spot.season, episode: spot.episode + 1 });
  // Someone who has seen some of it goes on from there.
  const from = out.find(({ id }) => !find(id)) ?? out[0]!;
  return {
    episode: spot?.episode ?? null,
    watched: spot ? (countThrough(seasoned, spot.season.id, spot.episode) ?? 0) : 0,
    season: spot?.season ?? null,
    seasoned,
    isSeen: out.every(({ id }) => !!find(id)) || (!!spot && isAtEnd(spot) && spot.season.id === out.at(-1)?.id),
    next: after && { says: `${after.season.label.toLowerCase()}, episode ${after.episode}`, go: () => setSpot(seasoned, after) },
    start: () => setSpot(seasoned, { season: from, episode: 0 }),
    finish: () => setStatus(out.map(seasonAsAnime), "seen"),
  };
}

/** The same for a manga, counted in chapters. One the club reads a part of stays on their reading list after that part. */
export function chaptersIn(show: ClubShow, { find, onList, readTo, addRead }: Pick<ReturnType<typeof useMangaCollection>, "find" | "onList" | "readTo" | "addRead">) {
  const listed = onList(show.id);
  const manga = { ...toAnime(show), ...listed, ...(show.upTo === null && show.episodes !== null && { total: show.episodes }) };
  const episode = listed?.episode ?? null;
  const isAtEnd = show.episodes !== null && episode !== null && episode >= show.episodes;
  const to = (chapter: number) => readTo(manga, chapter);
  return {
    episode, watched: episode ?? 0, to, isAtEnd,
    isSeen: isAtEnd || (episode === null && !!find(show.id)),
    start: () => to(0),
    finish: () => (show.upTo === null ? addRead(manga) : to(Math.max(show.upTo, episode ?? 0))),
  };
}

/** Where someone has a show themselves, from what's in this browser, so it moves the moment they tap. */
export function useMine(show: ClubShow, isChecking = false) {
  const anime = useCollection(SHOWS, START);
  const manga = useMangaCollection();
  const { isManga } = show;
  const { find, board } = isManga ? manga : anime;
  useSeasons();
  const isHere = useIsHere();
  const { status } = useAccount();
  const name = find(show.id)?.name ?? (isManga ? mangaName(show.id) : nameOf(show.id));
  const grade = board.grades[name];
  const place = board.four.includes(name) ? 0 : grade ? GRADES.indexOf(grade) + 1 : null;
  const chapters = isManga ? chaptersIn(show, manga) : null;
  const steps = chapters ? { ...chapters, next: null } : stepsIn(show, anime);
  const isDone = steps.isSeen || place !== null;
  /** They graded it before, and now they're going through it again, or through the next part of it. */
  const isAgain = place !== null && steps.episode !== null && !chapters?.isAtEnd;
  /** They're at the end of a later part, and haven't said yet if the grade still fits. */
  const isDue = isManga && manga.isDue(show.id, show.episodes);
  /** Grades it. What this returns takes that back. */
  const giveGrade = (to: Grade): (() => void) => {
    if (isManga) return manga.gradeRead(toAnime(show), to, show.upTo === null);
    const putBack = anime.setStatus([toAnime(show)], "seen");
    anime.firstGrade(name, to);
    return () => { anime.undo(board); putBack(); };
  };
  const keepGrade = () => manga.keepGrade(toAnime(show), show.upTo === null);
  const isReady = isHere && status === "in";
  /** A member the way things are right now. Taking their own grade back hides everyone else's grades and takes again. */
  const live = (member: Member): Member =>
    !isReady ? member : member.isMe ? { ...member, place, hasGrade: place !== null } : place === null ? { ...member, place: null, take: isChecking ? member.take : null }
    // A grade from an earlier part doesn't open what the others say about this one.
    : isManga && (isAgain || isDue) && !isChecking ? { ...member, take: null } : member;
  return { place, steps, chapters, isAgain, isDue, giveGrade, keepGrade, isDone, isReady, live };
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
