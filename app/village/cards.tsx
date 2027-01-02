import Link from "next/link";
import type { Anime } from "../../lib/catalog";
import type { Person } from "../../lib/village";
import { profileHref } from "../../lib/site";
import { remember } from "../anime/known";
import { Poster } from "../board/poster";
import { usePeek } from "../browse/peek";
import { COVERS, FranchiseTag } from "../franchise-tag";
import { Place } from "./place";

type Favorite = Person["four"][number];

/** Pointing at a cover says what it is, for whoever has never heard of it, and it opens the anime's page. */
function Cover({ show: { label, cover, isFranchise }, anime }: { show: Favorite; anime: number }) {
  const about: Anime = { id: anime, title: label, cover: cover?.large ?? "", color: cover?.color ?? null, year: null, isSequel: false };
  const peek = usePeek(about, true, isFranchise ? `Franchise: ${COVERS}` : null);
  return (
    <li>
      <Link className="art" href={`/anime?id=${anime}&from=village`} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(about); }}>
        <Poster show={{ label, cover }} />
        <span className="sr-only">{label}{isFranchise && ", the whole franchise"}</span>
      </Link>
      {isFranchise && <FranchiseTag isPart isHidden />}
      {peek.card}
    </li>
  );
}

export const Covers = ({ four }: { four: Favorite[] }) => (
  <ul aria-label="Mt. Rushmore">
    {four.map((show) => (show.anime === null
      ? <li key={show.name}><span className="art"><Poster show={show} /></span><span className="sr-only">{show.label}</span></li>
      : <Cover key={show.name} show={show} anime={show.anime} />))}
  </ul>
);

function Card({ person: { name, handle, isMe, four, favorite, graded, watching, why, place } }: { person: Person }) {
  return (
    <li>
      <article>
        <h3><Link href={profileHref(handle)}>{name}</Link>{isMe && <span className="me-mark">You</span>}{place !== null && <Place place={place} />}</h3>
        <Covers four={four} />
        {favorite && (
          <div className="favorite">
            <p>All-time favorite: <strong>{favorite.label}</strong>{favorite.isFranchise && <> <FranchiseTag /></>}</p>
            {favorite.why && <p>{favorite.why}</p>}
          </div>
        )}
        {why && <p className="why">{why}</p>}
        <p><Link className="all" href={profileHref(handle)}>See all {graded} rankings</Link>{watching && <span>Watching {watching}</span>}</p>
      </article>
    </li>
  );
}

export const Cards = ({ people, isBig = false }: { people: Person[]; isBig?: boolean }) => (
  <ul className="cards" data-big={isBig || undefined}>{people.map((person) => <Card key={person.handle} person={person} />)}</ul>
);
