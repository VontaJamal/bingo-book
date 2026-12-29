import "./name-form.css";
import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { changeProfile } from "../account";
import { useBusy } from "../click-feedback";
import { seenBy } from "./switches";
import { ADVICE, problemIn } from "../../lib/words";

/** Naming yourself. The first time, `asksListing` also asks whether people can find you, with neither answer picked for them. */
export function NameForm({ name, onDone, asksListing = false, autoFocus = false, children }: { name: string; onDone?: () => void; asksListing?: boolean; autoFocus?: boolean; children?: ReactNode }) {
  const [typed, setTyped] = useState(name);
  const [failure, setFailure] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useBusy(isSaving);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const problem = problemIn(typed);
    setFailure(problem ? ADVICE[problem] : "");
    if (problem) {
      input.current?.focus();
      return;
    }
    const listed = new FormData(event.currentTarget).get("listed");
    setIsSaving(true);
    const isSaved = await changeProfile({ name: typed.trim(), ...(listed !== null && seenBy(listed === "yes")) });
    setIsSaving(false);
    if (isSaved) onDone?.();
    else setFailure("That didn’t save. Try again.");
  };
  return (
    <form className="naming" onSubmit={save}>
      <label>
        What should we call you?
        <input ref={input} value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} pattern=".*\S.*" autoComplete="nickname" autoFocus={autoFocus} aria-invalid={failure !== "" && !!problemIn(typed)} aria-describedby={failure ? "name-problem" : undefined} required />
      </label>
      {failure && <p id="name-problem" role="alert">{failure}</p>}
      {asksListing && (
        <fieldset>
          <legend>Want other fans to find you?</legend>
          <p id="what-village">The Village is a page where people find others who like the same anime. If you join, anyone online can see your name, rankings and watch list. You can change this any time.</p>
          <label><input type="radio" name="listed" value="yes" required aria-describedby="what-village" />Yes, add me to the Village</label>
          <label><input type="radio" name="listed" value="no" required />No, keep my profile private</label>
        </fieldset>
      )}
      <button type="submit" aria-disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</button>
      {children}
    </form>
  );
}
