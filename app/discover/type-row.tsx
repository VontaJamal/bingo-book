import type { ReactNode } from "react";
import type { Anime, CategoryId } from "../../lib/catalog";
import type { Row } from "../../lib/rows";
import { oneEach } from "../../lib/seasons";
import { showOf } from "../use-seasons";
import { Blanks } from "../browse/blanks";
import { Sideways } from "../browse/sideways";
import { useCatalog } from "../browse/use-catalog";

/** With fewer than this, a type isn't worth a row. The shows are in the category anyway. */
const FEW = 4;

interface Props {
  category: CategoryId;
  row: Row;
  className: string;
  isLeftOut: (anime: Anime) => boolean;
  tile: (anime: Anime) => ReactNode;
}

/** One type of show inside a category, like cyberpunk in sci-fi, most popular first. */
export function TypeRow({ category, row, className, isLeftOut, tile }: Props) {
  const { anime, status, hasMore, loadMore } = useCatalog({ category, row: row.id });
  const shown = oneEach(anime.filter((one) => !isLeftOut(one)), showOf, "earliest");
  if (status !== "loading" && shown.length < FEW) return null;
  return (
    <Sideways title={row.name} className={className} onNearEnd={() => { if (hasMore && status !== "loading") loadMore(); }}>
      {shown.map(tile)}
      {anime.length === 0 ? <Blanks count={16} /> : hasMore && status !== "error" && <Blanks count={3} />}
    </Sideways>
  );
}
