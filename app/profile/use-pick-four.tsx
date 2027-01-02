import { useState } from "react";
import type { useCollection } from "../collection";
import { PickFourDialog } from "./pick-four-dialog";

/** Fills Mt. Rushmore from a wall of covers. */
export function usePickFour(collection: ReturnType<typeof useCollection>) {
  const [isOpen, setIsOpen] = useState(false);
  return {
    ask: () => setIsOpen(true),
    dialog: isOpen && <PickFourDialog collection={collection} onClose={() => setIsOpen(false)} />,
  };
}
