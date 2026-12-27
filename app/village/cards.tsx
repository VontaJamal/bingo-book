import Link from "next/link";
import { SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { Person } from "../../lib/village";
import { profileHref } from "../../lib/site";
import { remember } from "../anime/known";
import { Poster } from "../board/poster";
import { usePeek } from "../browse/peek";
import { Place } from "./place";

type Favorite = Person["four"][number];

/** Pointing at a cover says what it is, for whoever has never heard of it, and it opens the anime's page. */
function Cover({ show: { label, cover, isFranchise }, anime }: { show: Favorite; anime: number }) {
  const about: Anime = { id: anime, title: label, cover: cover?.large ?? "", color: cover?.color ?? null, year: null, isSequel: false };
  const peek = usePeek(about, true, isFranchise ? "Franchise" : null);
  return (
    <li>
      <Link className="art" href={`/anime?id=${anime}&from=village`} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(about); }}>
        <Poster show={{ label, cover }} />
        <span className="sr-only">{label}{isFranchise && ", the whole franchise"}</span>
      </Link>
      {isFranchise && <span className="franchise" aria-hidden="true">Franchise</span>}
      {peek.card}
    </li>
  );
}

/** Mt. Rushmore, with a frame for each spot that's still open. */
export const Covers = ({ four }: { four: Favorite[] }) => (
  <ul aria-label="Mt. Rushmore">
    {four.map((show) => (show.anime === null
      ? <li key={show.name}><span className="art"><Poster show={show} /></span><span className="sr-only">{show.label}</span></li>
      : <Cover key={show.name} show={show} anime={show.anime} />))}
    {Array.from({ length: SPOTS - four.length }, (_, i) => <li key={i} className="empty" aria-hidden="true"><span className="art"><span className="poster" /></span></li>)}
  </ul>
);

function Card({ person: { name, handle, isMe, four, graded, watching, why, place } }: { person: Person }) {
  return (
    <li>
      <article>
        <h3><Link href={profileHref(handle)}>{name}</Link>{isMe && <span className="me-mark">You</span>}{place !== null && <Place place={place} />}</h3>
        <Covers four={four} />
        {why && <p className="why">{why}</p>}
        <p>{graded} graded{watching && <span>Watching {watching}</span>}</p>
      </article>
    </li>
  );
}

export const Cards = ({ people }: { people: Person[] }) => (
  <ul className="cards">{people.map((person) => <Card key={person.handle} person={person} />)}</ul>
);
