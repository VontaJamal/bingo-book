import "./clubs.css";
import Link from "next/link";
import { type ClubCard, clubHref, type ClubStatus } from "../../lib/club";
import { Poster } from "../board/poster";
import { When } from "../club/when";
import { useIsHere } from "../use-is-here";

export const sayAsks = (asks: number) => (asks === 1 ? "1 person wants to join" : `${asks} people want to join`);

/** What a club is up to: the show and the day to be done. The page with all of them also says who's in it and how far they are. */
function Card({ club }: { club: ClubCard | ClubStatus }) {
  const { id, name, show, endsAt, asks } = club;
  const isHere = useIsHere();
  return (
    <li>
      <Link href={clubHref(id)}>
        <span className="art"><Poster show={{ label: show.title, cover: { large: show.cover, extraLarge: show.cover, color: show.color } }} /></span>
        <span className="words">
          <span className="name">{name}</span>
          <span className="show">Watching {show.title}</span>
          <span className="at">{isHere && new Date(endsAt) <= new Date() ? "Time’s up" : <>Finish by <When at={endsAt} /></>}</span>
          {"members" in club && <span className="about">{club.members.length === 1 ? "Just you so far" : club.members.join(", ")}</span>}
          {"members" in club && club.members.length > 1 && <span className="about">{club.graded} of {club.members.length} graded it</span>}
          {asks > 0 && <span className="asks">{sayAsks(asks)}</span>}
        </span>
      </Link>
    </li>
  );
}

export const ClubCards = ({ clubs }: { clubs: (ClubCard | ClubStatus)[] }) => <ul className="clubs">{clubs.map((club) => <Card key={club.id} club={club} />)}</ul>;

/** The anime clubs someone is in, and the way to start one. Nobody else gets to see that they're in one. */
export const Clubs = ({ clubs }: { clubs: ClubCard[] }) => (
  <section aria-labelledby="clubs">
    <h2 id="clubs">{clubs.length > 1 ? "Your anime clubs" : clubs.length === 1 ? "Your anime club" : "Start an anime club"}</h2>
    {clubs.length === 0 && <p>Watch the same show as your friends or family, then see what everyone thought. Only people you say yes to can join.</p>}
    {clubs.length > 0 && <ClubCards clubs={clubs} />}
    <p>{clubs.length > 0 ? <Link href="/club/new">Start another one</Link> : <Link className="go" href="/club/new">Start a club</Link>}</p>
  </section>
);
