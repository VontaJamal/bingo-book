import { useState } from "react";
import { VILLAGE_AGE } from "../../lib/age";
import { SPOTS } from "../../lib/board";
import { changeProfile } from "../account";
import type { ProfileRequest } from "../api/profile/types";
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

/** Hides someone's profile from everyone else. */
export const PrivateSwitch = ({ isPrivate }: { isPrivate: boolean }) => <Switch label="Private" isOn={isPrivate} toChange={(next) => ({ isPrivate: next })} />;

/** Puts someone in the Village, or takes them off. */
export const ListedSwitch = ({ isListed }: { isListed: boolean }) => <Switch label="Show me in the Village" isOn={isListed} toChange={(next) => ({ isListed: next })} />;

/** For a new account that looks like a blocked one. */
export const Held = () => <>Your profile has to be approved before anyone else can see it. You can use everything else until then.</>;

/** For someone who's too young for the Village. */
export const Teen = () => <>The Village and Connect are for people {VILLAGE_AGE} and older, so nobody else can see your profile. You can still be in an anime club with people you know. Your rankings and watch list work the same. This changes by itself the month after you turn {VILLAGE_AGE}.</>;

/** What's left to pick for a whole Mt. Rushmore. */
export const pickSays = (four: string[]) => (four.length === 0 ? "Pick your four" : `Pick ${SPOTS - four.length} more`);

/** Someone without a whole Mt. Rushmore isn't in the Village, whatever the switch says. This is what's left to do. */
export const FinishFour = ({ four, onPick }: { four: string[]; onPick: () => void }) => (
  <>People can find you in the Village once you’ve picked your four favorite anime. <button type="button" className="as-link" onClick={onPick}>{pickSays(four)}</button></>
);
