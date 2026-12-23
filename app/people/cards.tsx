import Link from "next/link";
import type { Person } from "../../lib/people";
import { profileHref } from "../../lib/site";
import { Poster } from "../board/poster";

function Card({ person: { name, handle, isMe, four, graded, watching, why } }: { person: Person }) {
  return (
    <li>
      <article>
        <h3><Link href={profileHref(handle)}>{name}</Link>{isMe && <span className="me-mark">You</span>}</h3>
        {four.length > 0
          ? <ul aria-label="Mt. Rushmore">{four.map((show) => <li key={show.name}><span className="art"><Poster show={show} /></span><span className="sr-only">{show.label}</span></li>)}</ul>
          : <p className="no-four">No Mt. Rushmore yet</p>}
        {why && <p className="why">{why}</p>}
        <p>{graded === 0 ? "Nothing graded yet" : `${graded} graded`}{watching && <span>Watching {watching}</span>}</p>
      </article>
    </li>
  );
}

export const Cards = ({ people }: { people: Person[] }) => (
  <ul className="cards">{people.map((person) => <Card key={person.handle} person={person} />)}</ul>
);
