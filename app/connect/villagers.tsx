import Link from "next/link";
import type { ReactNode } from "react";
import { profileHref } from "../../lib/site";
import type { Person } from "../../lib/village";
import { Poster } from "../board/poster";
import { useConnect } from "./use-connect";

export type Villager = Pick<Person, "name" | "handle" | "four">;

export interface Villagers {
  /** They asked, and wait for an answer. */
  asks: Villager[];
  connected: Villager[];
  /** Asked, and not answered yet. */
  asked: Villager[];
}

/** One villager, with their Mt. Rushmore, which opens their profile. */
const Row = ({ who: { name, handle, four }, children }: { who: Villager; children?: ReactNode }) => (
  <li>
    <Link href={profileHref(handle)}>
      {four.length > 0 && <span className="small-four" aria-hidden="true">{four.map((show) => <span key={show.name} className="art"><Poster show={show} /></span>)}</span>}
      <span className="name">{name}</span>
    </Link>
    {children}
  </li>
);

function Asks({ who }: { who: Villager }) {
  const { tie, isBusy, hasFailed, send } = useConnect(who.handle);
  const isDone = isBusy || tie !== null;
  return (
    <Row who={who}>
      <span className="answer">
        <button type="button" className="go" disabled={isDone} onClick={() => void send(true)} aria-label={`Connect with ${who.name}`}>Connect</button>
        <button type="button" className="quiet" disabled={isDone} onClick={() => void send(false)} aria-label={`Say no to ${who.name}`}>No thanks</button>
        <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
      </span>
    </Row>
  );
}

function Asked({ who }: { who: Villager }) {
  const { tie, isBusy, hasFailed, send } = useConnect(who.handle);
  return (
    <Row who={who}>
      <span className="answer">
        <button type="button" className="quiet" disabled={isBusy || tie !== null} onClick={() => void send(false)} aria-label={`Take back asking ${who.name}`}>Take it back</button>
        <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
      </span>
    </Row>
  );
}

/** Everyone someone is connected with, on their own page. Nobody else sees this. */
export function YourVillagers({ asks, connected, asked }: Villagers) {
  return (
    <section aria-labelledby="villagers" className="villagers">
      <h2 id="villagers">Your villagers</h2>
      {asks.length > 0 && <>
        <h3>{asks.length === 1 ? "Wants to connect with you" : `${asks.length} want to connect with you`}</h3>
        <ul>{asks.map((who) => <Asks key={who.handle} who={who} />)}</ul>
      </>}
      {connected.length > 0 && <>
        {(asks.length > 0 || asked.length > 0) && <h3>Connected</h3>}
        <ul>{connected.map((who) => <Row key={who.handle} who={who} />)}</ul>
      </>}
      {asked.length > 0 && <>
        <h3>Waiting for their answer</h3>
        <ul>{asked.map((who) => <Asked key={who.handle} who={who} />)}</ul>
      </>}
      {asks.length + connected.length + asked.length === 0 && <p>Nobody yet. Open someone in the Village and press Connect.</p>}
      <Link href="/village" className="all">Find other villagers</Link>
    </section>
  );
}
