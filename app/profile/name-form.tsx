import "./name-form.css";
import { type FormEvent, type ReactNode, useState } from "react";
import { changeProfile } from "../account";
import { useBusy } from "../click-feedback";

/** Naming yourself. The first time, `asksListing` also asks whether people can find you, with neither answer picked for them. */
export function NameForm({ name, onDone, asksListing = false, autoFocus = false, children }: { name: string; onDone?: () => void; asksListing?: boolean; autoFocus?: boolean; children?: ReactNode }) {
  const [typed, setTyped] = useState(name);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useBusy(isSaving);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const listed = new FormData(event.currentTarget).get("listed");
    setIsSaving(true);
    setHasFailed(false);
    const isSaved = await changeProfile({ name: typed.trim(), ...(listed !== null && { isListed: listed === "yes" }) });
    setIsSaving(false);
    if (isSaved) onDone?.();
    else setHasFailed(true);
  };
  return (
    <form className="naming" onSubmit={save}>
      <label>
        What should we call you?
        <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} pattern=".*\S.*" autoComplete="nickname" autoFocus={autoFocus} required />
      </label>
      {asksListing && (
        <fieldset>
          <legend>Want other fans to find you?</legend>
          <p id="what-village">The Village is a page where people find others who like the same anime. If you join, anyone online can see your name, rankings and watch list. You can leave any time.</p>
          <label><input type="radio" name="listed" value="yes" required aria-describedby="what-village" />Yes, add me to the Village</label>
          <label><input type="radio" name="listed" value="no" required />No, only people I give my ID or link to</label>
        </fieldset>
      )}
      <button type="submit" aria-disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</button>
      {children}
      {hasFailed && <p role="alert">That didn’t save. Try again.</p>}
    </form>
  );
}
