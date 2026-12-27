import "./set-sail.css";
import type { CSSProperties } from "react";

const WORDS = ["Set", "sail", "to", "watch"];

/** Wave after wave, each one breaking to the right. The front row has to be long enough to roll one wave along. */
const WAVES = `M-48 22${"c14 0 20 -17 37 -17c-10 5 -9 15 11 17".repeat(14)}V60H-48Z`;

/** For a show that's on none of the services. It isn't a link, so it's drawn as a picture and not as a button. */
export function SetSail() {
  let at = 0;
  return (
    <div className="set-sail">
      <p className="sr-only">Set sail to watch.</p>
      <div className="scene" aria-hidden="true">
        <svg className="sea far" width="624" height="60"><path d={WAVES} /></svg>
        <span className="lettering">
          {WORDS.map((word) => (
            <span key={word}>{[...word].map((letter) => <b key={at} style={{ "--at": at++ } as CSSProperties}>{letter}</b>)}</span>
          ))}
        </span>
        <svg className="ship" viewBox="0 0 96 100">
          <circle className="sun" cx="52" cy="42" r="36" />
          <path className="wood" d="M46 4h4v72h-4zM20 26h4v50h-4z" />
          <path className="flag" d="M50 4l24 5-9 5 7 7-22-3z" />
          <path className="sail" d="M52 22c22 4 30 20 27 42-8-5-18-6-27-4 6-12 6-26 0-38zM44 18c4 14 3 30-4 44-5-3-9-3-14-2 7-13 8-24 5-34 5-1 9-4 13-8zM18 32c2 10 1 20-5 30-3-2-6-2-10-1 6-8 8-16 7-23 3-1 6-3 8-6z" />
          <path className="hull" d="M2 68l12 4h56l22-10-14 30H16z" />
          <path className="plank" d="M13 79h70M17 86h62" />
        </svg>
        <svg className="sea near" width="624" height="60"><path d={WAVES} /></svg>
      </div>
    </div>
  );
}
