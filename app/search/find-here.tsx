import { type ComponentProps, lazy, Suspense } from "react";
import { Glass } from "./glass";

const load = () => import("./search-dialog");
const SearchDialog = lazy(async () => ({ default: (await load()).SearchDialog }));

/** Looks like a search box and opens the search over the page, so nobody has to leave what they're setting up. */
export const FindHere = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="find-here" onClick={onClick} onPointerEnter={() => void load()} onFocus={() => void load()}>
    <Glass />
    <span>{label}</span>
  </button>
);

/** The search, open from the moment it's on the page. */
export const Finder = (props: Omit<ComponentProps<typeof SearchDialog>, "isOpen">) => (
  <Suspense fallback={null}><SearchDialog isOpen {...props} /></Suspense>
);
