import type { ReactNode } from "react";
import type { Anime } from "../../../lib/catalog";
import type { useCollection } from "../../collection";
import type { useMangaCollection } from "../../manga/collection";
import type { SheetProps } from "./sheet";

/** What picking and grading both need. */
export interface StepProps {
  isManga: boolean;
  anime: ReturnType<typeof useCollection>;
  manga: ReturnType<typeof useMangaCollection>;
  popular: Anime[];
  /** Their page so far, beside the question. */
  sheetOf: (props?: Partial<SheetProps>) => ReactNode;
  /** Shakes the page, after something landed on it. */
  thump: () => void;
  /** Throws bits from something. */
  party: (from: Element, count?: number) => void;
  onNext: () => void;
}
