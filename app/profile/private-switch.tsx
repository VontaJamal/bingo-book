import { useState } from "react";
import { changeProfile } from "../account";

/** Hides someone's profile from everyone else. */
export function PrivateSwitch({ isPrivate }: { isPrivate: boolean }) {
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const change = async (next: boolean) => {
    setIsBusy(true);
    setHasFailed(!(await changeProfile({ isPrivate: next })));
    setIsBusy(false);
  };

  return (
    <>
      <label className="switch">
        <input type="checkbox" role="switch" checked={isPrivate} disabled={isBusy} onChange={(event) => void change(event.target.checked)} />
        Private
      </label>
      <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
    </>
  );
}
