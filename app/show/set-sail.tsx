/** One wave is 24 wide. There's one more than fits, so the water can move along by a wave and start over. */
const WATER = `M-24 0${"q6 -6 12 0t12 0".repeat(7)}V30H-24Z`;

/** For a show that's on none of the services. It doesn't lead anywhere, so it doesn't look like a button. */
export function SetSail() {
  return (
    <p className="streams set-sail">
      <span>Set sail to watch</span>
      <svg viewBox="0 0 112 56" aria-hidden="true">
        <g transform="translate(0 40)"><path className="far" d={WATER} /></g>
        <g className="boat">
          <path className="sail" d="M58 3c12 6 17 17 15 29H58zM54 10c-1 11-6 18-14 22h14z" />
          <path className="hull" d="M32 35h48l-8 14H41z" />
        </g>
        <g transform="translate(0 45)"><path className="near" d={WATER} /></g>
      </svg>
    </p>
  );
}
