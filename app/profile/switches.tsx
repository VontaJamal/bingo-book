import Link from "next/link";
import { useState } from "react";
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

/** Someone without a whole Mt. Rushmore isn't in the Village, whatever the switch says. This is what's left to do. With `onPick`, it's done right there instead of on another page. */
export const FinishFour = ({ four, hasShows, onPick }: { four: string[]; hasShows: boolean; onPick?: () => void }) => {
  const says = four.length === 0 ? "Pick your four" : `Pick ${SPOTS - four.length} more`;
  return (
    <>People can find you in the Village once you’ve picked your four favorite anime. {onPick ? <button type="button" className="as-link" onClick={onPick}>{says}</button> : <Link href={hasShows ? "/rankings" : "/discover?mark=seen"}>{says}</Link>}</>
  );
};
