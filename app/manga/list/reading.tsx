import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ClubCard } from "../../../lib/club";
import { mangaHref, type Reading, sayChapter } from "../../../lib/shelf";
import type { Anime } from "../../../lib/catalog";
import { UP_NEXT } from "../../../lib/watching";
import { remember } from "../../anime/known";
import { LIGHT } from "../../browse/browser";
import { SideContext, useInto } from "../../side";
import type { Undoable } from "../../undo-bar";
import { useIsHere } from "../../use-is-here";
import { useMangaCollection } from "../collection";
import { MangaTile } from "../discover/discover";

export const SMALL = "min-h-11 cursor-pointer text-left text-lg font-semibold underline underline-offset-4";
const GRID = "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]";

interface Props {
  /** Says what changed, in the page's own bar. */
  onLast: (last: Undoable) => void;
  /** What their clubs are reading, which has a place of its own on the page. */
  picks: ClubCard[];
}

const without = <One extends Anime>(list: One[], picks: ClubCard[]) => list.filter(({ id }) => !picks.some(({ show }) => show.id === id));

/** What they're reading, with the chapter they're on. One more is one tap. */
export function MangaReading({ onLast, picks }: Props) {
  const { reading: started, readTo } = useMangaCollection();
  const reading = without(started, picks);
  const isHere = useIsHere();
  const more = (manga: Reading) => {
    const to = (manga.episode ?? 0) + 1;
    onLast({ text: `${manga.title}: chapter ${to}`, undo: readTo(manga, to) });
  };
  return (
    <SideContext value="manga">
      <section aria-labelledby="reading" className="mt-8">
        <h2 id="reading" className="heading">Reading</h2>
        {!isHere ? null : reading.length === 0 ? <p className="mt-3 text-xl font-semibold">Manga you’ve started goes here, with the chapter you’re on.</p> : (
          <div className={`${GRID} mt-5`}>
            {reading.map((manga) => (
              <MangaTile key={manga.id} manga={manga} when={sayChapter(manga)}>
                {(!manga.total || (manga.episode ?? 0) < manga.total) && <button type="button" className={SMALL} aria-label={`Read one more chapter of ${manga.title}`} onClick={() => more(manga)}>+1 chapter</button>}
              </MangaTile>
            ))}
          </div>
        )}
      </section>
    </SideContext>
  );
}

/** What they want to read. */
export function MangaWanted({ onLast, picks }: Props) {
  const { wanted: waiting, readTo, addRead, takeOffList } = useMangaCollection();
  const wanted = without(waiting, picks);
  const isBoth = useInto() === "both";
  const isHere = useIsHere();
  const router = useRouter();
  const list = isBoth ? "list" : "reading list";
  const grade = (manga: Anime) => {
    remember(manga, mangaHref(manga.id));
    addRead(manga);
    router.push(mangaHref(manga.id)); // its page asks for the grade
  };
  return (
    <SideContext value="manga">
      <section aria-labelledby="to-read" className="mt-12">
        <h2 id="to-read" className="heading">{isBoth ? "Up next: manga" : UP_NEXT}</h2>
        {!isHere ? null : wanted.length === 0 ? (
          <div className="mt-3 text-xl font-semibold">
            <p>Nothing lined up yet. What’s your next obsession?</p>
            <Link href="/manga/discover" className={`${LIGHT} mt-4 inline-flex items-center`}>{isBoth ? "Find manga" : "Find something on Discover"}</Link>
          </div>
        ) : (
          <div className={`${GRID} mt-5`}>
            {wanted.map((manga) => (
              <MangaTile key={manga.id} manga={manga}>
                <span className="flex flex-wrap gap-x-4">
                  <button type="button" className={SMALL} onClick={() => onLast({ text: "Moved to Reading", undo: readTo(manga, 0) })}>Start reading</button>
                  <button type="button" className={SMALL} onClick={() => grade(manga)}>I’ve read it</button>
                  <button type="button" className={`${SMALL} text-paper/70`} onClick={() => onLast({ text: `${manga.title} is off your ${list}.`, undo: takeOffList(manga.id) })}>Take it off</button>
                </span>
              </MangaTile>
            ))}
          </div>
        )}
      </section>
    </SideContext>
  );
}
