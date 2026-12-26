export const GRID = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]";

/** Empty covers in the places the real ones will take. */
export function Blanks({ count = 12 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <span key={i} aria-hidden="true" className="blank mb-12 block aspect-[2/3]" />
  ));
}
