import Link from "next/link";
import { SPOTS } from "../../lib/board";
import { toMangaShow } from "../../lib/shelf";
import type { Anime } from "../../lib/catalog";
import { UP_NEXT } from "../../lib/watching";
import type { useMangaCollection } from "../manga/collection";
import { Rushmore, Shows } from "../profile/parts";

interface Props {
  collection: ReturnType<typeof useMangaCollection>;
  /** There's anime on the page too, so the headings say which is which. */
  isBoth: boolean;
}

/** Someone's four manga, on their own profile. */
export function MyMangaFour({ collection: { shows, board }, isBoth }: Props) {
  const left = SPOTS - board.four.length;
  return (
    <section aria-labelledby="manga-four" className="ink">
      <h2 id="manga-four">Mt. Rushmore{isBoth && ": manga"}</h2>
      {board.four.length > 0 && <Rushmore shows={shows} board={board} />}
      {left === SPOTS && <p>Your four favorite manga.</p>}
      {left > 0 && <p className="pick"><Link href="/manga" className="go">{left === SPOTS ? "Pick your four" : `Pick ${left} more`}</Link></p>}
      {shows.length > 0 && <Link href="/manga" className="all">All your manga rankings</Link>}
    </section>
  );
}

const Mangas = ({ manga }: { manga: Anime[] }) => {
  const shows = manga.map(toMangaShow);
  return <Shows names={shows.map(({ name }) => name)} shows={shows} />;
};

/** What they're reading and what's up next. */
export function MyReading({ collection: { reading, wanted }, isBoth, most }: Props & { most: number }) {
  const list = isBoth ? "/watch" : "/manga/list";
  return (
    <>
      {reading.length > 0 && (
        <section aria-labelledby="reading-now" className="ink">
          <h2 id="reading-now">Reading now</h2>
          <Mangas manga={reading.slice(0, most)} />
          <Link href={list} className="all">Update your chapters</Link>
        </section>
      )}
      {wanted.length > 0 && (
        <section aria-labelledby="to-read" className="ink">
          <h2 id="to-read">{UP_NEXT}{isBoth && ": manga"}</h2>
          <Mangas manga={wanted.slice(0, most)} />
          {wanted.length > most && <Link href={list} className="all">Your whole {isBoth ? "list" : "reading list"}</Link>}
        </section>
      )}
    </>
  );
}
