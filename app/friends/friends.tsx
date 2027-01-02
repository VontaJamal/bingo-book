import "../family/family.css";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { type KidsFriend, type Role, sayParents } from "../../lib/family";
import { type Friends, friendsHref } from "../../lib/friends";
import { profileHref } from "../../lib/site";
import { Row } from "../family/family";
import { useFriends } from "./use-friends";

const time = (at: string) => new Date(at).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" });

function Friend({ id, name, handle }: Friends["friends"][number]) {
  const { change, isBusy, problem } = useFriends();
  return (
    <Row what="Remove" sure={`You and ${name} won’t see each other’s profile anymore.`} isBusy={isBusy} problem={problem} onEnd={() => void change({ do: "end", id })}>
      <Link href={profileHref(handle)} className="name">{name}</Link>
    </Row>
  );
}

/** A link that's out. It stays after someone is added, because the next friend can use the same one. */
function Add({ endsAt, link, onCancel }: { endsAt: string; link: string | null; onCancel: () => void }) {
  const { change, isBusy, problem } = useFriends();
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState("");
  const [added, setAdded] = useState("");
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => setCopied("Copied."), () => setCopied("That didn’t copy. Select it instead."));
  const finish = async (event: FormEvent) => {
    event.preventDefault();
    setAdded("");
    const done = await change({ do: "finish", code });
    if (!done) return;
    setCode("");
    setAdded(`You and ${done.name} are friends now.`);
  };
  const cancel = async () => {
    if (await change({ do: "cancel" })) onCancel();
  };
  return (
    <>
      <ol>
        <li>
          <h3>Send the link to your friends</h3>
          {link ? <>
            <p className="link"><span>{link}</span><button type="button" className="go" onClick={() => void copy(link)}>Copy link</button><span role="status">{copied}</span></p>
            <p>The same link works for all of them, until <time dateTime={endsAt} suppressHydrationWarning>{time(endsAt)}</time>.</p>
          </> : <p>You made one already. It works until <time dateTime={endsAt} suppressHydrationWarning>{time(endsAt)}</time>. If you lost it, cancel it and make a new one.</p>}
        </li>
        <li>
          <h3>Type the numbers they see</h3>
          <p>Each friend gets their own 6 numbers when they open the link. Ask for them in person or on a call, so you know it’s really them.</p>
          <form onSubmit={(event) => void finish(event)}>
            <label>
              Your friend’s 6 numbers
              <input className="code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="off" required aria-invalid={!!problem} aria-describedby="friends-problem" />
            </label>
            <button type="submit" className="go" disabled={isBusy || code.length < 6}>Add friend</button>
          </form>
          <p className="problem" role="alert" id="friends-problem">{problem}</p>
          <p role="status">{added}</p>
        </li>
      </ol>
      <button type="button" className="quiet" disabled={isBusy} onClick={() => void cancel()}>Cancel this link</button>
    </>
  );
}

/** For someone under 18: the friends whose profiles they can see, and adding one. */
export function YourFriends({ friends, link, needsParent, roles }: Friends & { roles: Role[] }) {
  const { change, isBusy, problem } = useFriends();
  /** Only this page has it, and only until it's closed. */
  const [address, setAddress] = useState<string | null>(null);
  const make = async () => {
    const made = await change({ do: "make" });
    if (made?.key) setAddress(location.origin + friendsHref(made.key));
  };
  return (
    <section aria-labelledby="friends" className="family friends">
      <h2 id="friends">Your friends</h2>
      {friends.length > 0 && <ul>{friends.map((friend) => <Friend key={friend.id} {...friend} />)}</ul>}
      {needsParent ? <p>To add friends, first connect a parent with “Show it to a parent” at the top of this page.</p> : <>
        <p>Friends can see each other’s profile: your rankings, your watch list and your music. Only add people you know in real life.{roles.length > 0 && ` ${sayParents(roles).replace(/^y/, "Y")} can see who your friends are here, and can say no to one.`}</p>
        {link ? <Add endsAt={link.endsAt} link={address} onCancel={() => setAddress(null)} /> : <>
          <button type="button" className="go" disabled={isBusy} onClick={() => void make()}>Add friends</button>
          <p className="problem" role="alert">{problem}</p>
        </>}
      </>}
    </section>
  );
}

function KidsOne({ friend: { id, name, isStopped }, kid }: { friend: KidsFriend; kid: string }) {
  const { change, isBusy, problem } = useFriends();
  if (!isStopped) return (
    <Row what="Say no" sure={`${kid} and ${name} won’t see each other’s profile, and can’t add each other again until you allow it.`} isBusy={isBusy} problem={problem} onEnd={() => void change({ do: "stop", id })}><span>{name}</span></Row>
  );
  return (
    <li>
      <span>{name}: you said no</span>
      <span className="answer"><button type="button" className="quiet" disabled={isBusy} onClick={() => void change({ do: "allow", id })} aria-label={`Allow ${name} again`}>Allow again</button><span role="status">{problem}</span></span>
    </li>
  );
}

/** For a parent, under each kid: the names of their friends here. */
export const KidsFriends = ({ kid, friends }: { kid: string; friends: KidsFriend[] }) => (
  <div className="kids-friends">
    <h3>{kid}’s friends here</h3>
    {friends.length > 0 ? <ul>{friends.map((friend) => <KidsOne key={friend.id} friend={friend} kid={kid} />)}</ul> : <p>None yet. When {kid} adds one, you’ll see their name.</p>}
  </div>
);
