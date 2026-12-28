import { useEffect, useMemo, useState } from "react";
import { rankedOf, toAsked } from "../../lib/alike";
import { type Board, SPOTS } from "../../lib/board";
import type { Person } from "../../lib/village";
import type { Show } from "../../lib/shows";
import { useAccount } from "../account";
import { useCollection } from "../collection";
import { pickSays } from "../profile/switches";
import { Cards } from "./cards";

/** The last answer, so coming back from a profile shows it right away. */
let last: { asked: string; people: Person[] } | null = null;

/** Asks who is closest to what's ranked here, signed in or not. */
function useAlike(listed: Show[], start: Board) {
  const { status, profile } = useAccount();
  const { shows, board } = useCollection(listed, start);
  const asked = useMemo(() => JSON.stringify(toAsked(rankedOf(shows, board))), [shows, board]);
  const [answer, setAnswer] = useState(last);
  const [hasFailed, setHasFailed] = useState(false);
  const [tries, setTries] = useState(0);
  // Until the account answers, it isn't known whose list this is.
  const isReady = status !== "loading";
  const isEmpty = asked === "[]";
  const people = answer?.asked === asked ? answer.people : null;

  useEffect(() => {
    if (!isReady || isEmpty || last?.asked === asked) return;
    const controller = new AbortController();
    setHasFailed(false);
    fetch("/api/village/alike", { method: "POST", headers: { "Content-Type": "application/json" }, body: asked, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`The Village answered ${response.status}`);
        last = { asked, people: (await response.json()) as Person[] };
        setAnswer(last);
      })
      .catch(() => controller.signal.aborted || setHasFailed(true));
    return () => controller.abort();
  }, [asked, isReady, isEmpty, tries]);

  return { people, four: board.four, isFinishing: !!profile?.isListed && !profile.isPrivate, isReady, isEmpty, hasFailed, retry: () => setTries(tries + 1) };
}

/** Everyone, while that's only a few. Whoever likes the same things says so. */
export function Few({ people, listed, start }: { people: Person[]; listed: Show[]; start: Board }) {
  const { people: alike } = useAlike(listed, start);
  return <Cards isBig people={people.map((person) => ({ ...person, why: alike?.find(({ handle }) => handle === person.handle)?.why ?? null }))} />;
}

/** The people whose rankings are closest to what's ranked here. */
export function Alike({ listed, start, onPickFour }: { listed: Show[]; start: Board; onPickFour: () => void }) {
  const { people, four, isFinishing, isReady, isEmpty, hasFailed, retry } = useAlike(listed, start);
  return (
    <section aria-labelledby="alike">
      <h2 id="alike">Into what you’re into</h2>
      {isReady && isEmpty ? (
        <div className="ask">
          <p>Pick your four favorite anime, and the people who love the same ones show up here.</p>
          <button type="button" className="go" onClick={onPickFour}>{pickSays(four)}</button>
        </div>
      ) : (
        <div aria-live="polite" className={people ? undefined : "waiting"}>
          {/* Someone who's listed has this next to their switch. */}
          {isReady && !isFinishing && four.length < SPOTS && <button type="button" className="quiet" onClick={onPickFour}>{pickSays(four)}</button>}
          {hasFailed && <p>This didn’t load. <button type="button" className="quiet" onClick={retry}>Try again</button></p>}
          {people?.length === 0 && <p>The more you grade, the easier it is to find people like you.</p>}
          {people && people.length > 0 && <Cards people={people} />}
        </div>
      )}
    </section>
  );
}
