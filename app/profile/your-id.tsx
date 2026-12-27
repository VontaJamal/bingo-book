import "./your-id.css";
import { useState } from "react";

/** The ID someone gives out to be found. Their name can be anything, also one that's taken. */
export function YourId({ code }: { code: string }) {
  const [said, setSaid] = useState("");
  const copy = () => navigator.clipboard.writeText(code).then(() => setSaid("Copied."), () => setSaid("That didn’t copy. Select it instead."));
  return (
    <p className="your-id">
      Your ID <strong>{code}</strong>
      <button type="button" className="quiet" aria-label="Copy your ID" onClick={() => void copy()}>Copy</button>
      <span role="status">{said}</span>
    </p>
  );
}
