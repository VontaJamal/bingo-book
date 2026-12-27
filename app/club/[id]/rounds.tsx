import Link from "next/link";
import type { Round } from "../../../lib/club";
import { Poster } from "../../board/poster";
import { posterOf } from "../pick-show";

/** The other shows the club has had. `all` is the page with every one of them. */
export const Rounds = ({ title, rounds, hrefOf, all }: { title: string; rounds: Round[]; hrefOf: (id: string) => string; all: string }) => (
  <section aria-labelledby="others">
    <h2 id="others">{title}</h2>
    <ul className="rounds">
      {rounds.map(({ id, show }) => <li key={id}><Link href={hrefOf(id)}><span className="art"><Poster show={posterOf(show)} /></span><span className="name">{show.title}</span></Link></li>)}
    </ul>
    <p><Link className="all" href={all}>See the whole history</Link></p>
  </section>
);
