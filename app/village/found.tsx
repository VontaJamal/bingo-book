import "./found.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Board, SPOTS } from "../../lib/board";
import { profileHref } from "../../lib/site";
import { mainOf, type Show } from "../../lib/shows";
import type { Person } from "../../lib/village";
import { changeProfile, useAccount } from "../account";
import { useCollection } from "../collection";
import { ListedSwitch } from "../profile/switches";
import { YourId } from "../profile/your-id";
import { Covers } from "./cards";

/** Being listed is always their own choice, so the button says what it does before it does it. */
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

/** The Village before anyone else is in it: their own card, and the one thing left to do to be the first. */
export function Found({ people, listed, start }: { people: Person[]; listed: Show[]; start: Board }) {
  const router = useRouter();
  const { status, profile } = useAccount();
  const { shows, board, rankedShows } = useCollection(listed, start);
  const byName = new Map(shows.map((show) => [show.name, show]));
  const four = board.four.flatMap((name) => byName.get(name) ?? []).map((show) => ({ ...show, anime: mainOf(show) }));
  const isWhole = board.four.length === SPOTS;
  const isIn = !!profile?.isListed && !profile.isPrivate && isWhole;

  // They just joined. Someone else may have too.
  const isNew = status === "in" && isIn && people.length === 0;
  useEffect(() => { if (isNew) router.refresh(); }, [isNew, router]);

  const next = () => {
    if (status === "loading") return null;
    if (status === "out") return <Link className="go" href="/sign-in">Sign in</Link>;
    if (!profile) return <Link className="go" href="/me">Pick your name</Link>;
    if (!isWhole) return <Link className="go" href={shows.length > 0 ? "/rankings" : "/discover?mark=seen"}>{four.length === 0 ? "Pick your four" : `Pick ${SPOTS - four.length} more`}</Link>;
    if (profile.isPrivate) return <Link className="go" href="/me">Make your profile public</Link>;
    if (!profile.isListed) return <JoinButton />;
    return <><YourId code={profile.code} /><ListedSwitch isListed /></>;
  };

  return (
    <div className="found">
      <article>
        <h2>
          {profile ? <Link href={profileHref(profile.handle)}>{profile.name}</Link> : "You"}
          {status !== "loading" && isWhole && <span className="me-mark" data-not-yet={!isIn || undefined}>{isIn ? "You" : "Not listed yet"}</span>}
        </h2>
        <Covers four={four} />
        {rankedShows.length > 0 && <p>{rankedShows.length} graded</p>}
      </article>
      <div className="next">{next()}</div>
    </div>
  );
}
