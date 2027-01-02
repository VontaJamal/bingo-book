import { type ReactNode, useEffect } from "react";
import { type Anime, type CategoryId, type Coming, fetchComing } from "../../lib/catalog";
import { oneEach } from "../../lib/seasons";
import { sayRelease } from "../../lib/watching";
import { Blanks } from "../browse/blanks";
import { Sideways } from "../browse/sideways";
import { showOf } from "../use-seasons";
import { pagesOf } from "./pages-of";

const useComing = pagesOf<Coming, string>(
  async (page, signal, categories) => {
    const { coming, hasMore } = await fetchComing(categories.split(",") as CategoryId[], page, signal);
    return { items: coming, hasMore };
  },
  ({ anime }) => anime.id,
);

interface Props {
  /** With more than one, only what's in all of them. A change needs a new `key`. */
  categories: readonly CategoryId[];
  title: string;
  className: string;
  isKnown: (anime: Anime) => boolean;
  tile: (anime: Anime, when: string) => ReactNode;
}

/** What isn't out yet in these categories, with its release as far as it's known, the ones most people wait for first. */
export function ComingSoon({ categories, title, className, isKnown, tile }: Props) {
  const { items, page, hasMore, hasFailed, loadMore } = useComing(categories.join(","));
  useEffect(() => {
    if (page === 0) loadMore();
    // Once, when the page opens. After that, scrolling asks.
  }, []);

  const shown = oneEach(items.filter(({ anime }) => !isKnown(anime)).map((one) => ({ ...one, id: one.anime.id })), showOf, "earliest");
  if (shown.length === 0 && (page > 0 || hasFailed)) return null;
  return (
    <Sideways title={title} className={className} onNearEnd={loadMore}>
      {shown.map(({ anime, release }) => tile(anime, sayRelease(release)))}
      {hasMore && !hasFailed && <Blanks count={page === 0 ? 16 : 3} />}
    </Sideways>
  );
}
