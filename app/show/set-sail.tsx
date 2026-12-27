/** One wave is 24 wide. There's one more than fits, so the water can move along by a wave and start over. */
const WATER = `M-24 0${"q6 -6 12 0t12 0".repeat(7)}V30H-24Z`;

/** For a show that's on none of the services. It doesn't lead anywhere, so it doesn't look like a button. */
export function SetSail() {
  return (
    <p className="streams set-sail">
      <span>Set sail to watch</span>
      <svg viewBox="0 0 96 56" aria-hidden="true">
        <g transform="translate(-4 43)"><path className="far" d={WATER} /></g>
        <g className="ship">
          <path className="mast" d="M48 2v36M29 11v24M72 33l18-10" />
          <path className="flag" d="M48 1l13 3.5-13 3.5z" />
          <path className="sail" d="M22 13h12c3 5 3 9 0 14H22c3-5 3-9 0-14zM36 9h27c5 8 5 16 0 24H36c5-8 5-16 0-24z" />
          <path className="bones" d="M44 27l15-9M44 18l15 9" />
          <path className="skull" d="M51.5 13.5a6 6 0 0 1 3.5 11v3h-7v-3a6 6 0 0 1 3.5-11z" />
          <path className="eyes" d="M47.6 20a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0M52 20a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0" />
          <path className="hull" d="M15 27l12 3 4 6h32l18-6c-2 13-9 22-19 22H34c-11 0-18-10-19-25z" />
          <path className="trim" d="M18 36c4 4 8 5 14 5h31c6 0 10-2 14-5" />
        </g>
        <g transform="translate(0 47)"><path className="near" d={WATER} /></g>
      </svg>
    </p>
  );
}
