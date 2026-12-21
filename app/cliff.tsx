import type { Show } from "../lib/rankings";

const displayName = (name: string) => name.replace(/ \(franchise\)$/, "");

/** The top four, cut into a cliff face above a row of village roofs. */
export function Cliff({ shows }: { shows: Show[] }) {
  return (
    <section aria-labelledby="rushmore">
      <svg viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden className="block h-20 w-full sm:h-28">
        <path d="M0 150V96L70 70 150 82 230 38 330 52 420 14 540 30 640 8 760 34 850 20 960 58 1050 46 1130 86 1200 76V150Z" fill="var(--color-rock)" />
        <path d="M0 96L70 70 150 82 230 38 330 52 420 14 540 30 640 8 760 34 850 20 960 58 1050 46 1130 86 1200 76V90L1130 100 1050 62 960 74 850 38 760 52 640 26 540 48 420 34 330 70 230 58 150 98 70 86 0 112Z" fill="var(--color-rock-light)" />
      </svg>
      <div className="-mt-px bg-rock px-4 pb-10 sm:px-8">
        <h2 id="rushmore" className="carved mx-auto max-w-6xl pb-5 text-center font-display text-2xl sm:text-3xl">
          Mt. Rushmore
        </h2>
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {shows.map((show) => (
            <li
              key={show.name}
              className="flex min-h-48 min-w-0 flex-col items-center justify-center rounded-t-full border-b-8 border-rock-light bg-rock-dark px-4 pt-12 pb-5 text-center shadow-[inset_10px_12px_0_var(--color-carved)] sm:min-h-60"
            >
              <span className="font-display text-xl leading-tight text-page sm:text-3xl">{displayName(show.name)}</span>
              {show.includes && <span className="mt-3 text-sm leading-snug text-page">{show.includes}</span>}
            </li>
          ))}
        </ul>
      </div>
      <svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMax slice" aria-hidden className="block h-20 w-full bg-rock">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const x = i * 160 - 30;
          const y = i % 2 ? 14 : 30;
          return (
            <g key={i}>
              <path d={`M${x + 18} ${y + 30}H${x + 162}V90H${x + 18}Z`} fill="#f3dcb4" />
              <path d={`M${x + 104} ${y + 30}H${x + 162}V90H${x + 104}Z`} fill="#d8b482" />
              <path d={`M${x} ${y + 34}Q${x + 50} ${y + 26} ${x + 66} ${y}H${x + 114}Q${x + 130} ${y + 26} ${x + 180} ${y + 34}Z`} fill="var(--color-roof)" />
              <path d={`M${x + 104} ${y + 34}L${x + 96} ${y}H${x + 114}Q${x + 130} ${y + 26} ${x + 180} ${y + 34}Z`} fill="#94240f" />
              <path d={`M${x + 50} ${y + 46}h16v16h-16zM${x + 78} ${y + 46}h16v16h-16z`} fill="var(--color-carved)" />
            </g>
          );
        })}
      </svg>
    </section>
  );
}
