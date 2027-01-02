import "./clubs.css";
import Link from "next/link";
import { type ClubCard, clubHref, type ClubStatus, wordsFor } from "../../lib/club";
import { Poster } from "../board/poster";
import { When } from "../club/when";
import { ByInto } from "../side";
import { useIsHere } from "../use-is-here";

export const sayAsks = (asks: number) => (asks === 1 ? "1 person wants to join" : `${asks} people want to join`);

/** What a club is up to: the show and the day to be done, in the time where whoever looks is. The page with all of them also says how many people are in it. */
function Card({ club }: { club: ClubCard | ClubStatus }) {
  const { id, name, show, endsAt, asks } = club;
  const isHere = useIsHere();
  return (
    <li className={show.isManga ? "ink" : undefined}>
      <Link href={clubHref(id)}>
        <span className="art"><Poster show={{ label: show.title, cover: { large: show.cover, extraLarge: show.cover, color: show.color } }} /></span>
        <span className="words">
          <span className="name">{name}</span>
          <span className="show">{show.says}</span>
          {show.isManga && <span className="about">Manga</span>}
          <span className="at">{isHere && new Date(endsAt) <= new Date() ? "Time’s up" : <>Finish by <When at={endsAt} /></>}</span>
          {"members" in club && club.members > 1 && <span className="about">{club.members} members, {club.graded === club.members ? "all graded it" : `${club.graded} graded it`}</span>}
          {asks > 0 && <span className="asks">{sayAsks(asks)}</span>}
        </span>
      </Link>
    </li>
  );
}

export const ClubCards = ({ clubs }: { clubs: (ClubCard | ClubStatus)[] }) => <ul className="clubs">{clubs.map((club) => <Card key={club.id} club={club} />)}</ul>;

/** The clubs someone is in, and the way to start one. Nobody else gets to see that they're in one. */
export const Clubs = ({ clubs }: { clubs: ClubCard[] }) => (
  <section aria-labelledby="clubs">
    <h2 id="clubs">{clubs.length > 1 ? "Your clubs" : clubs.length === 1 ? `Your ${wordsFor(clubs[0]!.show.isManga).club}` : <ByInto anime="Start an anime watch club" manga="Start a manga club" both="Start an anime or manga club" />}</h2>
    {clubs.length === 0 && <p><ByInto anime="Watch the same show as your friends or family" manga="Read the same manga as your friends or family" both="Watch or read the same thing as your friends or family" />, then see what everyone thought. Only people you say yes to can join.</p>}
    {clubs.length > 0 && <ClubCards clubs={clubs} />}
    <p>{clubs.length > 0 ? <Link href="/club/new">Start another one</Link> : <Link className="go" href="/club/new"><ByInto anime="Start Watch Club" manga="Start Manga Club" both="Start a Club" /></Link>}</p>
  </section>
);
