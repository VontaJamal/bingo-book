import { MOST_NAME } from "../../lib/club";
import { ADVICE, problemIn } from "../../lib/words";

interface Props { name: string; label: string; first?: string; hint?: string; autoComplete?: string }

/** A box for a name other people read. */
const TypedName = ({ name, label, first, hint, autoComplete = "off" }: Props) => (
  <label>
    {label}
    <input
      name={name}
      defaultValue={first}
      maxLength={MOST_NAME}
      autoComplete={autoComplete}
      required
      onChange={({ currentTarget }) => {
        const problem = problemIn(currentTarget.value);
        currentTarget.setCustomValidity(problem ? ADVICE[problem] : currentTarget.value && !currentTarget.value.trim() ? "Type a name, not only spaces." : "");
      }}
    />
    {hint && <small>{hint}</small>}
  </label>
);

/** For someone who doesn't have a name here yet, because the rest of the club has to know who they are. */
export const NameBox = () => <TypedName name="me" label="What should we call you?" hint="A nickname is fine. The club sees it." autoComplete="nickname" />;
/** `first` is what it's called now. */
export const ClubNameBox = ({ first }: { first?: string }) => <TypedName name="name" label={first ? "Club name" : "Name your club"} {...(first && { first })} />;
