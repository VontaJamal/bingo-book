import Link from "next/link";
import type { ReactNode } from "react";
import type { Anime } from "../../lib/catalog";
import { toShow } from "../../lib/shows";
import { Poster } from "../board/poster";

/** Naruto, One Piece and Death Note, which about everyone knows. */
const [LEFT, RIGHT, WATCHED] = [20, 21, 1535];
/** The wall starts after the shows on the board in the next section, so the same covers aren't there twice in a row. */
const WALL = [14, 26] as const;

const Cover = ({ anime, big }: { anime: Anime | undefined; big?: boolean }) => anime && <span className="art"><Poster show={toShow(anime)} big={big} isLazy /></span>;

function Panel({ href, name, text, children }: { href: string; name: string; text: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href}>
        <span className="panel" aria-hidden="true"><span className="inside">{children}</span></span>
        <h3>{name}</h3>
        <p>{text}</p>
      </Link>
    </li>
  );
}

/** What there is to do with other people. */
export function VillagePanels({ popular }: { popular: Anime[] }) {
  const byId = (id: number) => popular.find((anime) => anime.id === id);
  return (
    <section className="folk" aria-labelledby="folk">
      <h2 id="folk">Find your <em>village</em></h2>
      <ul>
        <Panel href="/village" name="The Village" text="See how other fans rank their anime.">
          <span className="wall">{popular.slice(...WALL).map((anime) => <Cover key={anime.id} anime={anime} />)}</span>
        </Panel>
        <Panel href="/village" name="Connect" text="Connect with people who like the same anime as you.">
          <span className="pair"><Cover anime={byId(LEFT)} big /><Cover anime={byId(RIGHT)} big /></span>
        </Panel>
        <Panel href="/club" name="Watch clubs" text="Pick an anime and watch it with your friends.">
          <span className="due"><Cover anime={byId(WATCHED)} big /><span><b>3</b>days left</span></span>
        </Panel>
      </ul>
      <Link href="/village" className="go">See who’s in the Village</Link>
    </section>
  );
}
