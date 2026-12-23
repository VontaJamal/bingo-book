import { useState } from "react";
import { changeProfile } from "../account";
import type { ProfileRequest } from "../api/profile/types";

function Switch({ label, isOn, toChange }: { label: string; isOn: boolean; toChange: (next: boolean) => ProfileRequest }) {
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const change = async (next: boolean) => {
    setIsBusy(true);
    setHasFailed(!(await changeProfile(toChange(next))));
    setIsBusy(false);
  };

  return (
    <>
      <label className="switch">
        <input type="checkbox" role="switch" checked={isOn} disabled={isBusy} onChange={(event) => void change(event.target.checked)} />
        {label}
      </label>
      <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
    </>
  );
}

/** Hides someone's profile from everyone else. */
export const PrivateSwitch = ({ isPrivate }: { isPrivate: boolean }) => <Switch label="Private" isOn={isPrivate} toChange={(next) => ({ isPrivate: next })} />;

/** Puts someone on the People page, or takes them off. */
export const ListedSwitch = ({ isListed }: { isListed: boolean }) => <Switch label="Show me on People" isOn={isListed} toChange={(next) => ({ isListed: next })} />;
