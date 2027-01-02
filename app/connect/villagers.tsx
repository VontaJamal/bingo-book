import Link from "next/link";
import type { ReactNode } from "react";
import { profileHref } from "../../lib/site";
import type { Villager } from "../../lib/your-village";
import { Poster } from "../board/poster";
import { useConnect } from "./use-connect";
import { useFold } from "./use-fold";

export interface Villagers {
  /** They asked, and wait for an answer. */
  asks: Villager[];
  connected: Villager[];
  /** Asked, and not answered yet. */
  asked: Villager[];
  /** How many there are, because only the first few may be here. */
  counts: { asks: number; connected: number; asked: number };
}

export const SmallFour = ({ four }: Pick<Villager, "four">) => four.length > 0 && <span className="small-four" aria-hidden="true">{four.map((show) => <span key={show.name} className="art"><Poster show={show} /></span>)}</span>;

/** One villager, with their Mt. Rushmore, which opens their profile. */
const Row = ({ who: { name, handle, four }, children }: { who: Villager; children?: ReactNode }) => (
  <li>
    <Link href={profileHref(handle)}>
      <SmallFour four={four} />
      <span className="name">{name}</span>
    </Link>
    {children}
  </li>
);

export function Asks({ who }: { who: Villager }) {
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

export function Asked({ who }: { who: Villager }) {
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

/** What the heading says while the list is folded, so nobody who asked is missed. */
const tally = ({ asks, connected }: Villagers["counts"]) =>
  asks > 0 ? (asks === 1 ? "1 wants to connect" : `${asks} want to connect`) : connected === 1 ? "1 villager" : connected > 1 && `${connected} villagers`;

/** A few people someone is connected with, on their own page: the newest, or the ones they picked. Nobody else sees this. The heading folds it away, and /village/yours has everyone. */
export function YourVillagers({ asks, connected, asked, counts }: Villagers) {
  const { isFolded, toggle } = useFold();
  return (
    <section aria-labelledby="villagers" className="villagers">
      <div className="title">
        <h2 id="villagers">
          <button type="button" aria-expanded={!isFolded} aria-controls="village-list" onClick={toggle}>
            Your Village
            <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true"><path d="M2 2l9 9 9-9" fill="none" stroke="currentColor" strokeWidth="4" /></svg>
          </button>
        </h2>
        <p data-asks={asks.length > 0 || undefined}>{tally(counts)}</p>
      </div>
      <div id="village-list">
        {asks.length > 0 && <>
          <h3>{counts.asks === 1 ? "Wants to connect with you" : `${counts.asks} want to connect with you`}</h3>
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
        <div className="ways-on">
          {counts.asks + counts.connected + counts.asked > 0 && <Link href="/village/yours" className="all">{counts.connected > connected.length ? `See all ${counts.connected} villagers` : "Search and group them"}</Link>}
          {counts.connected > connected.length && <Link href="/village/yours?pick=front" className="all">Pick who’s here</Link>}
          <Link href="/village" className="all">Find other villagers</Link>
        </div>
      </div>
    </section>
  );
}
