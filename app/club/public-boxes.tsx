import { useState } from "react";
import { VILLAGE_AGE } from "../../lib/age";
import { FIRST_MOST, LEAST_MOST, MOST_MEMBERS, wordsFor } from "../../lib/club";

interface Props {
  isManga: boolean;
  /** How many people fit now. Null for a private club. */
  first: number | null;
  /** How many are in it. */
  members?: number;
  /** It was public before, so it stays for grown-ups. */
  isGrown?: boolean;
}

/** Private, or public with a limit on how many people fit. */
export function PublicBoxes({ isManga, first, members = 1, isGrown = false }: Props) {
  const [isPublic, setIsPublic] = useState(first !== null);
  const least = Math.max(LEAST_MOST, members);
  return (
    <>
      <fieldset className="which-season">
        <legend>Who can find your club?</legend>
        <label><input type="radio" name="seen" value="private" checked={!isPublic} onChange={() => setIsPublic(false)} /><span><strong>Private</strong><small>Only people with your link</small></span></label>
        <label><input type="radio" name="seen" value="public" checked={isPublic} onChange={() => setIsPublic(true)} /><span><strong>Public</strong><small>Anyone {VILLAGE_AGE} or older</small></span></label>
      </fieldset>
      {isPublic ? (
        <div className="boxes public-most">
          <label>Member limit
            <input type="number" name="most" defaultValue={first ?? Math.max(FIRST_MOST, members)} min={least} max={MOST_MEMBERS} required />
            <small>People can search for your {wordsFor(isManga).one} and ask to join. You still say yes to each one, and everyone has to be {VILLAGE_AGE} or older.</small>
          </label>
        </div>
      ) : isGrown && <p className="note">It stays {VILLAGE_AGE} and up, because people who found it while it was public can still be in it.</p>}
    </>
  );
}

/** What's in the boxes above: how many people fit, or null for a private club. */
export function readMost(form: HTMLFormElement): number | null {
  const data = new FormData(form);
  return data.get("seen") === "public" ? Number(data.get("most")) : null;
}
