import "./clubs.css";
import Link from "next/link";
import { type ClubCard, clubHref, type OpenClub } from "../../lib/club";
import { Poster } from "../board/poster";
import { OpenClubs } from "../club/open-clubs";
import { When } from "../club/when";
import { useIsHere } from "../use-is-here";

/** What a club is up to: the show and when they meet, or that it's time for the next one. */
function Card({ club: { id, name, show, meetsAt } }: { club: ClubCard }) {
  const isHere = useIsHere();
  return (
    <li>
      <Link href={clubHref(id)}>
        <span className="art"><Poster show={{ label: show.title, cover: { large: show.cover, extraLarge: show.cover, color: show.color } }} /></span>
        <span className="words">
          <span className="name">{name}</span>
          <span className="show">{show.title}</span>
          <span className="at">{isHere && new Date(meetsAt) <= new Date() ? "Time to talk about it" : <When at={meetsAt} />}</span>
        </span>
      </Link>
    </li>
  );
}

/** The anime clubs someone is in, the way to start one, and the ones anyone can join. */
export function Clubs({ clubs, open }: { clubs: ClubCard[]; open: OpenClub[] }) {
  return (
    <>
    <section aria-labelledby="clubs">
      <h2 id="clubs">{clubs.length > 1 ? "Your anime clubs" : clubs.length === 1 ? "Your anime club" : "Start an anime club"}</h2>
      {clubs.length === 0 && <p>Everyone watches the same show, then you get on a video call and talk about it.</p>}
      {clubs.length > 0 && <ul className="clubs">{clubs.map((club) => <Card key={club.id} club={club} />)}</ul>}
      <p>{clubs.length > 0 ? <Link href="/club">Start another one</Link> : <Link className="go" href="/club">Start a club</Link>}</p>
    </section>
    {open.length > 0 && <OpenClubs title="Open clubs you can join" clubs={open} />}
    </>
  );
}
