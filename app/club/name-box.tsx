import { ADVICE, problemIn } from "../../lib/words";

/** For someone who doesn't have a name here yet, because the rest of the club has to know who they are. */
export const NameBox = () => (
  <label>
    What should we call you?
    <input
      name="me"
      maxLength={40}
      pattern=".*\S.*"
      autoComplete="nickname"
      required
      onChange={({ currentTarget }) => {
        const problem = problemIn(currentTarget.value);
        currentTarget.setCustomValidity(problem ? ADVICE[problem] : "");
      }}
    />
    <small>A nickname is fine. The club sees it.</small>
  </label>
);
