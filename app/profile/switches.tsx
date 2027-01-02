import Link from "next/link";
import { useState } from "react";
import { VILLAGE_AGE } from "../../lib/age";
import { SPOTS } from "../../lib/board";
import { type Role, sayViewers } from "../../lib/family";
import { changeProfile } from "../account";
import type { ProfileReply, ProfileRequest } from "../api/profile/types";
import { useBusy } from "../click-feedback";

function Switch({ label, isOn, toChange }: { label: string; isOn: boolean; toChange: (next: boolean) => ProfileRequest }) {
  /** Where they just put it. It moves right away, and goes back when it didn't save. */
  const [asked, setAsked] = useState<boolean | null>(null);
  useBusy(asked !== null);
  const [hasFailed, setHasFailed] = useState(false);

  const change = async (next: boolean) => {
    setAsked(next);
    setHasFailed(false);
    setHasFailed(!(await changeProfile(toChange(next))));
    setAsked(null);
  };

  return (
    <>
      <label className="switch">
        <input type="checkbox" role="switch" checked={asked ?? isOn} disabled={asked !== null} onChange={(event) => void change(event.target.checked)} />
        {label}
      </label>
      <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
    </>
  );
}

/** The one choice about who sees someone: everyone, or nobody else. */
export const seenBy = (isInVillage: boolean): ProfileRequest => ({ isListed: isInVillage, isPrivate: !isInVillage });

/** On, anyone can find them in the Village. Off, their profile is private. */
export const VillageSwitch = ({ profile: { isListed, isPrivate } }: { profile: ProfileReply }) => <Switch label="Show me in the Village" isOn={isListed && !isPrivate} toChange={seenBy} />;

/** What the switch means while it's off. Someone from when "only with my link" was a choice keeps that until they pick, so nobody is seen by more people, or fewer, without asking for it. */
export function WhileOff({ profile: { isListed, isPrivate } }: { profile: ProfileReply }) {
  const [hasFailed, setHasFailed] = useState(false);
  if (isPrivate) return <>Your profile is private. Only you can see it.</>;
  if (isListed) return null;
  const hide = async () => setHasFailed(!(await changeProfile(seenBy(false))));
  return <>People with your link can still see your profile. <button type="button" className="as-link" onClick={() => void hide()}>Make it private</button>{hasFailed && " That didn’t save. Try again."}</>;
}

/** For a new account that looks like a blocked one. */
export const Held = () => <>Your profile has to be approved before anyone else can see it. You can use everything else until then.</>;

/** On the page of someone who's too young for the Village. They may have just signed up, so it doesn't name what they haven't seen. */
export const Teen = ({ parents, hasFriends }: { parents: Role[]; hasFriends: boolean }) => <>Only {sayViewers(parents, hasFriends)} can see your profile until you’re {VILLAGE_AGE}. You can still rank anime, keep a watch list and be in an anime club with people you know.</>;

/** In the Village itself, for someone who's too young to join. */
export const TeenJoin = () => <>You can join the Village when you’re {VILLAGE_AGE}. Until then, nobody here can see your profile, except friends you add yourself. <Link href="/me" className="as-link">Add friends</Link></>;

/** What's left to pick for a whole Mt. Rushmore. */
export const pickSays = (four: string[]) => (four.length === 0 ? "Pick your four" : `Pick ${SPOTS - four.length} more`);

/** Someone without a whole Mt. Rushmore isn't in the Village, whatever the switch says. This is what's left to do. */
export const FinishFour = ({ four, onPick }: { four: string[]; onPick: () => void }) => (
  <>People can find you in the Village once you’ve picked your four favorite anime. <button type="button" className="as-link" onClick={onPick}>{pickSays(four)}</button></>
);
