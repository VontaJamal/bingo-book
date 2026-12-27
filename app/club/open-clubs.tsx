import Link from "next/link";
import { clubHref, type OpenClub } from "../../lib/club";
import { Poster } from "../board/poster";
import { posterOf } from "./pick-show";
import { When } from "./when";

/** Clubs anyone can join. Each one opens what it's about first. */
export const OpenClubs = ({ title, clubs }: { title: string; clubs: OpenClub[] }) => (
  <section aria-labelledby="open-clubs">
    <h2 id="open-clubs">{title}</h2>
    <ul className="clubs">
      {clubs.map(({ id, name, show, meetsAt, count, most }) => (
        <li key={id}>
          <Link href={clubHref(id)}>
            <span className="art"><Poster show={posterOf(show)} /></span>
            <span className="words">
              <span className="name">{name}</span>
              <span className="show">{show.title}</span>
              <span className="count">{count} of {most} people</span>
              <span className="at"><When at={meetsAt} /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);
