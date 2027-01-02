import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { ADVICE, problemIn } from "../../../lib/words";
import { changeProfile } from "../../account";
import type { ProfileRequest } from "../../api/profile/types";
import { useBusy } from "../../click-feedback";
import { seenBy } from "../../profile/switches";

const FAILED = "That didn’t save. Try again.";

/** Saves the name, and with it who can see them. */
function useProfile(onSaved: () => void) {
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState("");
  useBusy(isSaving);
  const save = async (body: ProfileRequest) => {
    if (isSaving) return;
    setIsSaving(true);
    setFailure("");
    const isSaved = await changeProfile(body);
    setIsSaving(false);
    if (isSaved) onSaved();
    else setFailure(FAILED);
  };
  return { isSaving, failure, setFailure, save };
}

interface NameProps {
  name: string;
  isTeen: boolean;
  /** The Village is the next question. The name is saved with that answer, so nobody's page is up before they've decided who sees it. */
  isAsked: boolean;
  onType: (name: string) => void;
  onNext: () => void;
  sheet: ReactNode;
}

/** The name goes on their page while they type it. */
export function NameStep({ name, isTeen, isAsked, onType, onNext, sheet }: NameProps) {
  const input = useRef<HTMLInputElement>(null);
  const { isSaving, failure, setFailure, save } = useProfile(onNext);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = problemIn(name);
    const why = !name.trim() ? "Type a name first." : problem ? ADVICE[problem] : "";
    setFailure(why);
    if (why) return input.current?.focus();
    if (isAsked) return onNext();
    void save({ name: name.trim(), ...(!isTeen && seenBy(false)) });
  };
  return (
    <main className="split">
      <form className="asking middle" onSubmit={submit} noValidate>
        <h1 tabIndex={-1}><label htmlFor="your-name">What should we call you?</label></h1>
        <input ref={input} id="your-name" name="nickname" value={name} onChange={(event) => { onType(event.target.value); setFailure(""); }} maxLength={40} autoComplete="nickname" autoFocus required aria-invalid={(failure !== "" && failure !== FAILED) || undefined} aria-describedby="name-hint name-problem" />
        <p id="name-hint" className="small-print">{isTeen ? "Use any name you want. Only your friends and people in a club with you see it." : "Use any name you want, even one somebody else has."}</p>
        <p id="name-problem" className="problem" role="alert">{failure}</p>
        <button type="submit" className="go big" aria-disabled={isSaving}>{isSaving ? "Saving…" : "That’s me"}</button>
      </form>
      {sheet}
    </main>
  );
}

/** Being found is a question of its own, and neither answer is picked for them. */
export function AskVillage({ name, onNext, sheet }: Pick<NameProps, "name" | "onNext" | "sheet">) {
  const { isSaving, failure, save } = useProfile(onNext);
  const answer = (isIn: boolean) => void save({ name: name.trim(), ...seenBy(isIn) });
  return (
    <main className="split">
      <div className="asking middle">
        <h1 tabIndex={-1}>Want other fans to <em>find you?</em></h1>
        <p className="line">The Village is a page where people find others who like the same anime. If you join, anyone online can see your name, rankings and watch list.</p>
        <div className="acts">
          <button type="button" className="go big" aria-disabled={isSaving} onClick={() => answer(true)}>Add me to the Village</button>
          <button type="button" className="go big dark" aria-disabled={isSaving} onClick={() => answer(false)}>Keep my profile private</button>
        </div>
        <p className="small-print">You can change this any time.</p>
        <p className="problem" role="alert">{failure}</p>
      </div>
      {sheet}
    </main>
  );
}
