export const GRID = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]";

/** What the search box of a page says before anyone types. */
export const EXAMPLES = "Naruto, Bleach, Haikyu…";

/** Empty covers in the places the real ones will take. */
export function Blanks({ count = 12 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <span key={i} aria-hidden="true" className="blank mb-12 block aspect-[2/3]" />
  ));
}

/** The shapes of a page of anime, for the moment before the page itself is there. It goes under the menu. */
export const BlankPage = ({ title }: { title: string }) => (
  <main className="px-5 pt-5">
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
      <h1 className="flex-[1_1_300px] font-poster text-5xl leading-none uppercase sm:text-7xl">{title}</h1>
      <div className="flex-[0_1_360px] text-lg font-bold max-sm:flex-[1_1_100%]" aria-hidden="true">
        Search
        <span className="mt-1 flex h-[50px] items-center bg-white px-4 text-xl text-page-dark/50">{EXAMPLES}</span>
      </div>
    </div>
    <span className="blank mt-6 mb-7 block h-12" aria-hidden="true" />
    <div className={GRID}><Blanks count={18} /></div>
  </main>
);
