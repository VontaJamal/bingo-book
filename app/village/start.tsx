import "./start.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { type Board, SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { type ClubCard, clubHref } from "../../lib/club";
import { mainOf, type Show } from "../../lib/shows";
import type { Person } from "../../lib/village";
import { changeProfile, useAccount } from "../account";
import { remember } from "../anime/known";
import { Poster } from "../board/poster";
import { usePeek } from "../browse/peek";
import { useCollection } from "../collection";
import { ListedSwitch } from "../profile/switches";
import { YourId } from "../profile/your-id";
import { Covers } from "./cards";

const ROWS = 3;

/** For the look, and to point at. The slab covers some of them, so the keyboard and screen readers skip these. Discover has them all. */
function Panel({ anime }: { anime: Anime }) {
  const peek = usePeek(anime, true);
  return (
    <li>
      <Link className="art" href={`/anime?id=${anime.id}&from=village`} tabIndex={-1} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(anime); }}>
        <Poster show={{ label: anime.title, cover: { large: anime.cover, extraLarge: anime.cover } }} />
      </Link>
      {peek.card}
    </li>
  );
}

/** Being listed is always their own choice, so it says what the button does before they press it. */
function JoinButton() {
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const join = async () => {
    setIsBusy(true);
    setHasFailed(!(await changeProfile({ isListed: true })));
    setIsBusy(false);
  };
  return (
    <>
      <button type="button" className="go" disabled={isBusy} aria-describedby="join-means" onClick={() => void join()}>Show me in the Village</button>
      <p id="join-means">Anyone can find you and see your rankings and watch list.</p>
      <p role="status">{hasFailed && "That didn’t save. Try again."}</p>
    </>
  );
}

interface Props {
  /** The clubs they're in. */
  clubs: ClubCard[];
  people: Person[];
  popular: Anime[];
  listed: Show[];
  start: Board;
  /** The box for an ID, only for someone who came here with one. */
  search: ReactNode;
}

/** The Village before anyone else is in it: a wall of shows, what it's for, and the one thing left to do. */
export function Start({ clubs, people, popular, listed, start, search }: Props) {
  const router = useRouter();
  const { status, profile } = useAccount();
  const { shows, board } = useCollection(listed, start);
  const byName = new Map(shows.map((show) => [show.name, show]));
  const four = board.four.flatMap((name) => byName.get(name) ?? []).map((show) => ({ ...show, anime: mainOf(show) }));
  const isWhole = board.four.length === SPOTS;
  const isIn = profile ? profile.isListed && !profile.isPrivate && isWhole : people.length > 0;

  // They just joined. Someone else may have too.
  const isNew = status === "in" && isIn && people.length === 0;
  useEffect(() => { if (isNew) router.refresh(); }, [isNew, router]);

  const next = () => {
    if (status === "loading") return null;
    if (status === "out") return <Link className="go" href="/sign-in">Sign in to join</Link>;
    if (!profile) return <Link className="go" href="/me">Pick your name</Link>;
    if (!isWhole) return <Link className="go" href={shows.length > 0 ? "/rankings" : "/discover?mark=seen"}>{four.length === 0 ? "Pick your four" : `Pick ${SPOTS - four.length} more`}</Link>;
    if (profile.isPrivate) return <Link className="go" href="/me">Make your profile public</Link>;
    if (!profile.isListed) return <JoinButton />;
    return <><YourId code={profile.code} /><ListedSwitch isListed /></>;
  };

  return (
    <main className="starting">
      <div className="slab">
        <h1>{isIn ? <>You’re in the <em>village</em></> : <>Find your <em>village</em></>}</h1>
        <p className="lead">{isIn ? "Give your friends your ID so they can find you." : "Find people who love the same anime you do."}</p>
        {four.length > 0 && <article><Covers four={four} /></article>}
        <div className="next">{next()}</div>
        <p className="clubs-line">
          {clubs.map(({ id, name }) => <Link key={id} href={clubHref(id)}>{name}</Link>)}
          <Link href="/club">{clubs.length > 0 ? "Start or join another anime club" : "Start or join an anime club"}</Link>
        </p>
        {search}
      </div>
      <div className="wall" aria-hidden="true">
        {Array.from({ length: ROWS }, (_, row) => (
          <ul key={row}>{popular.filter((_, i) => i % ROWS === row).map((anime) => <Panel key={anime.id} anime={anime} />)}</ul>
        ))}
      </div>
    </main>
  );
}
