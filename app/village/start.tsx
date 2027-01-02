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
import { useBusy } from "../click-feedback";
import { useCollection } from "../collection";
import { Held, pickSays, seenBy, TeenJoin, VillageSwitch } from "../profile/switches";
import { YourId } from "../profile/your-id";
import { Covers } from "./cards";
import { ByInto } from "../side";
import { sayAsks } from "./clubs";
import { PickName } from "./pick-name";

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
  useBusy(isBusy);
  const [hasFailed, setHasFailed] = useState(false);
  const join = async () => {
    setIsBusy(true);
    setHasFailed(!(await changeProfile(seenBy(true))));
    setIsBusy(false);
  };
  return (
    <>
      <button type="button" className="go" disabled={isBusy} aria-describedby="join-means" onClick={() => void join()}>Show me in the Village</button>
      <p id="join-means">Anyone online can see your name, rankings and watch list. You can leave any time.</p>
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
  onPickFour: () => void;
}

/** The Village before anyone else is in it: a wall of shows, what it's for, and the one thing left to do. */
export function Start({ clubs, people, popular, listed, start, search, onPickFour }: Props) {
  const router = useRouter();
  const { status, profile, isTeen } = useAccount();
  const { shows, board } = useCollection(listed, start);
  const byName = new Map(shows.map((show) => [show.name, show]));
  const four = board.four.flatMap((name) => byName.get(name) ?? []).map((show) => ({ ...show, anime: mainOf(show) }));
  const isWhole = board.four.length === SPOTS;
  const isIn = isTeen ? false : profile ? profile.isListed && !profile.isPrivate && !profile.isHeld && isWhole : people.length > 0;

  // They just joined. Someone else may have too.
  const isNew = status === "in" && isIn && people.length === 0;
  useEffect(() => { if (isNew) router.refresh(); }, [isNew, router]);

  const next = () => {
    if (status === "loading") return null;
    if (status === "out") return <Link className="go" href="/sign-in">Sign in to join</Link>;
    if (isTeen) return <p><TeenJoin /></p>;
    if (!profile) return <PickName />;
    if (!isWhole) return <button type="button" className="go" onClick={onPickFour}>{pickSays(board.four)}</button>;
    if (profile.isHeld) return <p><Held /></p>;
    if (!profile.isListed) return <JoinButton />;
    return <><YourId code={profile.code} /><VillageSwitch profile={profile} /></>;
  };

  return (
    <main className="starting">
      <div className="slab">
        <h1>{isIn ? <>You’re in the <em>village</em></> : <>Find your <em>village</em></>}</h1>
        <p className="lead">{isIn ? "You’re the first one here. When other people join, you’ll see their favorites and rankings on this page." : "Find people who love the same anime you do."}</p>
        {four.length > 0 && <article><Covers four={four} /></article>}
        <div className="next">{next()}</div>
        <p className="clubs-line">
          {clubs.map(({ id, name, asks }) => <Link key={id} href={clubHref(id)}>{name}{asks > 0 && `: ${sayAsks(asks)}`}</Link>)}
          <Link href="/club/new">{clubs.length > 0 ? <ByInto anime="Start another anime watch club" manga="Start another manga club" both="Start another club" /> : <ByInto anime="Start an anime watch club" manga="Start a manga club" both="Start an anime or manga club" />}</Link>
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
