const INK = "#0b0b0d";
const PAPER = "#f4f1ea";
const SAIL = "#24242b";
const SHINE = "#4b4b57";
const WOOD = "#9a5426";
const GOLD = "#ffd84a";

/** One wave is 24 wide. There's one more than fits, so the water can move along by a wave and start over. */
const WATER = `M-36 0${"q6 -7 12 0t12 0".repeat(9)}V30H-36Z`;

const HULL = "M2 38L34 46 38 60Q64 71 92 60L97 51 119 44C115 66 105 82 93 96H28C14 82 6 62 2 38Z";
const MAIN_SAIL = "M41 13Q62 3 85 8C103 23 104 42 91 56L83 51 79 55 70 49Q54 47 38 55C51 41 51 27 41 13Z";
const FRONT_SAIL = "M97 13Q120 22 134 35 114 35 102 47 107 30 97 13Z";
const BACK_SAIL = "M7 16Q20 11 32 14C42 23 42 33 35 41Q22 36 5 39C13 31 13 24 7 16Z";
const FLAG = "M64-8Q74-4 84-10 81-3 85 2 74 4 64 0Z";
const MASTS = "M64-8V62M20 8V46";
const BOWSPRIT = "M107 48L135 32";

/** A pirate ship in ink. The light edge around all of it is what keeps its shape readable at 56 pixels tall. */
export function PirateShip() {
  return (
    <svg viewBox="-12 -14 160 108" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path className="far" d={WATER} transform="translate(0 79)" />
      <g className="ship" fill="none" stroke={INK} strokeWidth="2.6">
        <path d={HULL + MAIN_SAIL + FRONT_SAIL + BACK_SAIL + FLAG + MASTS + BOWSPRIT} fill={PAPER} stroke={PAPER} strokeWidth="6" />
        <path d="M64-2L3 36M64 0L134 32" stroke={PAPER} strokeWidth="1.5" />
        <path d={MASTS + BOWSPRIT} strokeWidth="6.5" />
        <path d={MASTS + BOWSPRIT} stroke={WOOD} />

        <path d={BACK_SAIL} fill={SAIL} />
        <path d="M10 17Q15 15 19 14.5C26 23 25 31 19 37Q14 36 9 37C15 30 15 24 10 17Z" fill={SHINE} stroke="none" />
        <path d={FRONT_SAIL} fill="#e8160c" />
        <path d="M103 18Q111 27 107 41 113 36 121 34 115 25 103 18Z" fill="#a80f08" stroke="none" />
        <path d={MAIN_SAIL} fill={SAIL} />
        <path d="M44.5 14Q53 9.5 60 8.5C71 23 70 36 60 46Q51 46.5 43 51C54 39 54 27 44.5 14Z" fill={SHINE} stroke="none" />
        <Skull />
        <path d={FLAG} fill="#e8160c" />

        <path d={HULL} fill={WOOD} />
        <path d="M7 58Q24 66 40 71 66 82 94 71 106 66 113 62C108 77 101 87 93 96H28C17 86 11 73 7 58Z" fill="#5e2f14" stroke="none" />
        <path d="M5 48L36 56 40 67Q65 77 91 67L97 59 115 53" stroke={GOLD} strokeWidth="3.4" />
        <path d={HULL} />
        <path d="M4 38V31" />
        <circle cx="4" cy="28" r="4" fill={GOLD} strokeWidth="2" />
      </g>
      <path className="near" d={WATER} transform="translate(-3 84)" />
    </svg>
  );
}

function Skull() {
  return (
    <g transform="translate(77 29) rotate(-4) scale(1.15)" stroke={PAPER}>
      <path d="M-11 9L11-4M-11-4L11 9" strokeWidth="3.6" />
      <path d="M-12.5 8h0M-10.5 10.5h0M12.5 8h0M10.5 10.5h0M-12.5-3h0M-10.5-5.5h0M12.5-3h0M10.5-5.5h0" strokeWidth="4.6" />
      <path d="M0-12c6.5 0 9.5 4.5 9.5 9.5 0 3-1.5 5-4 6V8h-11V3.5c-2.5-1-4-3-4-6 0-5 3-9.5 9.5-9.5z" fill={PAPER} stroke={SAIL} strokeWidth="2" />
      <path d="M-6.8-3.5l5 1.5c0 3-1 4-2.6 4s-2.9-2-2.4-5.5zM6.8-3.5l-5 1.5c0 3 1 4 2.6 4s2.9-2 2.4-5.5z" fill={SAIL} stroke="none" />
      <path d="M-2 5v2M2 5v2" stroke={SAIL} strokeWidth="1.4" />
    </g>
  );
}
