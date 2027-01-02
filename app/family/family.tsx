import "./family.css";
import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import { type Family, familyHref, MOST_PARENTS, type Role, ROLES, type Waiting } from "../../lib/family";
import { profileHref } from "../../lib/site";
import { KidsFriends } from "../friends/friends";
import { useFamily } from "./use-family";

const day = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const time = (at: string) => new Date(at).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" });

interface RowProps { children: ReactNode; what: string; sure: string; isBusy: boolean; problem: string; onEnd: () => void; below?: ReactNode }

/** One person someone shares with, and the way out of it. Ending it takes a second press. */
export function Row({ children, what, sure, isBusy, problem, onEnd, below }: RowProps) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <li>
      {children}
      <span className="answer">
        {isAsking ? <>
          <span>{sure}</span>
          <button type="button" className="go" disabled={isBusy} onClick={onEnd}>{what}</button>
          <button type="button" className="quiet" disabled={isBusy} onClick={() => setIsAsking(false)}>Keep it</button>
        </> : <button type="button" className="quiet" onClick={() => setIsAsking(true)}>{what}</button>}
        <span role="status">{problem}</span>
      </span>
      {below}
    </li>
  );
}

function FamilyRow({ id, ...row }: Omit<RowProps, "isBusy" | "problem" | "onEnd"> & { id: string }) {
  const { change, isBusy, problem } = useFamily();
  return <Row {...row} isBusy={isBusy} problem={problem} onEnd={() => void change({ do: "end", id })} />;
}

/** A link that's out. The numbers show that whoever opened it is the person they're talking to, and not someone else who got the link. */
function Finish({ waiting: { id, role, endsAt }, link, onDone }: { waiting: Waiting; link: string | null; onDone: () => void }) {
  const { change, isBusy, problem } = useFamily();
  const [code, setCode] = useState("");
  const [said, setSaid] = useState("");
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => setSaid("Copied."), () => setSaid("That didn’t copy. Select it instead."));
  const finish = async (event: FormEvent) => {
    event.preventDefault();
    if (await change({ do: "finish", code })) onDone();
  };
  return (
    <>
      <ol>
        <li>
          <h3>Send the link to your {role}</h3>
          {link ? <>
            <p className="link"><span>{link}</span><button type="button" className="go" onClick={() => void copy(link)}>Copy link</button><span role="status">{said}</span></p>
            <p>Don’t send it to anyone else. It works once, until <time dateTime={endsAt} suppressHydrationWarning>{time(endsAt)}</time>.</p>
          </> : <p>You made it already. It works until <time dateTime={endsAt} suppressHydrationWarning>{time(endsAt)}</time>. If you lost it, cancel it and make a new one.</p>}
        </li>
        <li>
          <h3>Type the numbers they see</h3>
          <p>When your {role} opens the link, there are 6 numbers on their screen. Ask for them in person or on a call.</p>
          <form onSubmit={(event) => void finish(event)}>
            <label>
              The 6 numbers
              <input className="code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="off" required aria-describedby="family-problem" />
            </label>
            <button type="submit" className="go" disabled={isBusy || code.length < 6}>Let them see it</button>
          </form>
          <p className="problem" role="alert" id="family-problem">{problem}</p>
          <p>If your {role} says the link was already used, someone else opened it. They can’t see anything. Cancel it and make a new one.</p>
        </li>
      </ol>
      <button type="button" className="quiet" disabled={isBusy} onClick={() => void change({ do: "end", id })}>Cancel this link</button>
    </>
  );
}

/** For someone under 18: who can see their profile, and letting a parent in. Only they can start it. */
export function ParentLink({ family: { parents, waiting } }: { family: Family }) {
  const { change, isBusy, problem } = useFamily();
  const [isOpen, setIsOpen] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  /** Only this page has it, and only until it's closed. */
  const [link, setLink] = useState<string | null>(null);

  const make = async (event: FormEvent) => {
    event.preventDefault();
    const made = role && (await change({ do: "make", role }));
    if (made?.key) setLink(location.origin + familyHref(made.key));
  };
  const close = () => {
    setIsOpen(false);
    setRole(null);
    setLink(null);
  };

  return (
    <div className="family">
      {parents.length > 0 && (
        <ul>
          {parents.map(({ id, role, since }) => (
            <FamilyRow key={id} id={id} what="Stop sharing" sure={`Your ${role} won’t see your profile anymore.`}>
              <span>Your {role}, since <time dateTime={since} suppressHydrationWarning>{day(since)}</time></span>
            </FamilyRow>
          ))}
        </ul>
      )}
      {waiting ? <Finish key={waiting.id} waiting={waiting} link={link} onDone={close} />
        : isOpen ? (
          <form onSubmit={(event) => void make(event)}>
            <fieldset>
              <legend>Who do you want to show your profile?</legend>
              {(Object.keys(ROLES) as Role[]).map((one) => (
                <label key={one}><input type="radio" name="role" value={one} checked={role === one} onChange={() => setRole(one)} required />{ROLES[one]}</label>
              ))}
            </fieldset>
            <p>They can look at your profile, see the names of your friends here, and say no to one. They can’t change it or write to you here. You can stop it whenever you want.</p>
            <div className="answer">
              <button type="submit" className="go" disabled={isBusy}>Make a link</button>
              <button type="button" className="quiet" onClick={close}>Not now</button>
            </div>
            <p className="problem" role="alert">{problem}</p>
          </form>
        ) : parents.length < MOST_PARENTS && <button type="button" className="as-link" onClick={() => setIsOpen(true)}>{parents.length > 0 ? "Show it to another parent" : "Show it to a parent"}</button>}
    </div>
  );
}

/** For a parent: the profiles their kids let them see. */
export const YourKids = ({ kids }: { kids: Family["kids"] }) => (
  <section aria-labelledby="kids" className="family">
    <h2 id="kids">Your family</h2>
    <ul>
      {kids.map(({ id, name, handle, friends }) => (
        <FamilyRow key={id} id={id} below={<KidsFriends kid={name} friends={friends} />} what="Remove" sure={`You won’t see this profile anymore. Only ${name} can let you back in.`}>
          <Link href={profileHref(handle)} className="name">{name}</Link>
        </FamilyRow>
      ))}
    </ul>
  </section>
);

