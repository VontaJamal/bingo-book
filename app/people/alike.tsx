import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { rankedOf, toAsked } from "../../lib/alike";
import type { Board } from "../../lib/board";
import type { Person } from "../../lib/people";
import type { Show } from "../../lib/shows";
import { useAccount } from "../account";
import { useCollection } from "../collection";
import { Cards } from "./cards";

/** The last answer, so coming back from a profile shows it right away. */
let last: { asked: string; people: Person[] } | null = null;

/** The people whose rankings are closest to what's ranked here, signed in or not. */
export function Alike({ listed, start }: { listed: Show[]; start: Board }) {
  const { status } = useAccount();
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
    fetch("/api/people/alike", { method: "POST", headers: { "Content-Type": "application/json" }, body: asked, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`The People page answered ${response.status}`);
        last = { asked, people: (await response.json()) as Person[] };
        setAnswer(last);
      })
      .catch(() => controller.signal.aborted || setHasFailed(true));
    return () => controller.abort();
  }, [asked, isReady, isEmpty, tries]);

  return (
    <section aria-labelledby="alike">
      <h2 id="alike">Into what you’re into</h2>
      {isReady && isEmpty ? (
        <div className="ask">
          <p>Pick your four favorite anime, and the people who love the same ones show up here.</p>
          <Link className="go" href={status === "out" ? "/" : "/discover?mark=seen"}>{status === "out" ? "Pick your four" : "Add shows you’ve seen"}</Link>
        </div>
      ) : (
        <div aria-live="polite" className={people ? undefined : "waiting"}>
          {hasFailed && <p>This didn’t load. <button type="button" className="quiet" onClick={() => setTries(tries + 1)}>Try again</button></p>}
          {people?.length === 0 && <p>Nobody here has your taste yet. The more you grade, the easier it is to find someone.</p>}
          {people && people.length > 0 && <Cards people={people} />}
        </div>
      )}
    </section>
  );
}
