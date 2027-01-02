import { animate, spring, stagger } from "animejs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useTransition } from "react";
import { VILLAGE_AGE } from "../../../lib/age";
import { type Board, SPOTS } from "../../../lib/board";
import type { Anime } from "../../../lib/catalog";
import { type Kinds, toGrade } from "../../../lib/landing";
import type { Into } from "../../../lib/shelf";
import { type Show, toShow } from "../../../lib/shows";
import { useAccount } from "../../account";
import { calm } from "../../board/calm";
import { Poster } from "../../board/poster";
import { useCatalog } from "../../browse/use-catalog";
import { useBusy } from "../../click-feedback";
import { Held } from "../../profile/switches";
import { Four, Tiers } from "./sheet";

const LANDED_MS = 620;
const APART_MS = 110;

interface Props {
  into: Into;
  isTeen: boolean;
  shows: Show[];
  board: Board;
  popular: Anime[];
  kinds: Kinds;
  party: (from: Element) => void;
}

/** Their page, full size, and what there is to do from here. */
export function Done({ into, isTeen, shows, board, popular, kinds, party }: Props) {
  const isManga = into === "manga";
  const { profile } = useAccount();
  const router = useRouter();
  const [isOpening, startOpening] = useTransition();
  useBusy(isOpening);
  const root = useRef<HTMLElement>(null);
  const { anime: mangas } = useCatalog(into === "anime" ? { category: "popular" } : { manga: "popular" });

  useLayoutEffect(() => {
    if (!root.current || calm()) return;
    const covers = [...root.current.querySelectorAll(".top-four li")];
    const words = root.current.parentElement!.querySelectorAll(".site-nav > nav > a");
    const menu = words.length > 0 && animate(words, { y: [-60, 0], delay: stagger(70, { start: 500 }), ease: spring({ stiffness: 320, damping: 20 }) });
    const falls = covers.map((cover, i) => animate(cover, { y: [innerHeight, 0], rotate: [i % 2 ? 14 : -14, 0], delay: 120 + i * APART_MS, ease: spring({ stiffness: 170, damping: 17 }) }));
    const bursts = covers.slice(0, board.four.length).map((cover, i) => setTimeout(() => party(cover), LANDED_MS + i * APART_MS));
    return () => {
      bursts.forEach(clearTimeout);
      [menu, ...falls].forEach((one) => one && one.revert());
    };
  }, []);

  const ids = new Set(shows.map(({ id }) => id));
  const more = isManga ? mangas.filter(({ id }) => !ids.has(id)) : toGrade(popular, shows.flatMap(({ name, id, cover }) => (board.four.includes(name) ? [{ id: id ?? cover?.id ?? 0 }] : [])), kinds, 24).filter(({ id }) => !ids.has(id));
  const covers = (some: Anime[]) => <span className="strip" aria-hidden="true">{some.map((one) => <span key={one.id} className="art"><Poster show={toShow(one)} big isLazy /></span>)}</span>;
  const isFull = board.four.length >= SPOTS;
  const isListed = !!profile?.isListed && !isTeen && !profile.isHeld;

  return (
    <main ref={root} className="ready">
      <h1 tabIndex={-1}>{profile?.name}</h1>
      <p className="small-print">
        {profile?.isHeld ? <Held />
          : isTeen ? <>Only you can see your profile until you’re {VILLAGE_AGE}. You can add friends on your profile.</>
          : isListed ? (isFull ? "You’re in the Village. People who like the same anime can find you." : "People can find you in the Village once you’ve picked your four favorite anime.")
          : "Your profile is private. Only you can see it."}
      </p>
      <Four shows={shows} board={board} popular={isManga && mangas.length > 0 ? mangas : popular} />
      <p className="acts"><button type="button" className="go big" onClick={() => startOpening(() => router.refresh())}>{isFull ? "Open your profile" : "Finish it on your profile"}</button></p>

      <h2>What’s next?</h2>
      <ul className="nexts">
        <li><Link href={isManga ? "/manga/discover" : "/discover"}>{covers(more.slice(0, 4))}<h3>{isManga ? "Find your next read" : "Find your next watch"}</h3><p>Open anything that looks good and put it on your list.</p></Link></li>
        {into === "both" && <li className="inked"><Link href="/manga">{covers(mangas.slice(0, 4))}<h3>Pick your manga four</h3><p>Manga gets a Mt. Rushmore of its own.</p></Link></li>}
        {isListed && isFull && <li><Link href="/village">{covers(more.slice(4, 8))}<h3>See who’s like you</h3><p>People who like what you like, closest first.</p></Link></li>}
        <li><Link href="/club/new">{covers(more.slice(8, 12))}<h3>Start a club</h3><p>{isManga ? "Read" : "Watch"} the same thing as your friends, then see what everyone thought.</p></Link></li>
      </ul>

      {Object.keys(board.grades).length > 0 && <><h2>Your rankings</h2><Tiers shows={shows} board={board} /></>}
    </main>
  );
}
