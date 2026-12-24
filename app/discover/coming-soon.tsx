import { type ReactNode, useEffect } from "react";
import { type Anime, fetchComing } from "../../lib/catalog";
import { sayRelease } from "../../lib/watching";
import { Blanks } from "../browse/blanks";
import { Sideways } from "../browse/sideways";
import { pagesOf } from "./pages-of";

const useComing = pagesOf(
  async (page, signal) => {
    const { coming, hasMore } = await fetchComing(page, signal);
    return { items: coming, hasMore };
  },
  ({ anime }) => anime.id,
);

interface Props {
  className: string;
  isKnown: (anime: Anime) => boolean;
  tile: (anime: Anime, when: string) => ReactNode;
}

/** What isn't out yet, with its release as far as it's known, the ones most people wait for first. */
export function ComingSoon({ className, isKnown, tile }: Props) {
  const { items, page, hasMore, hasFailed, loadMore } = useComing();
  useEffect(() => {
    if (page === 0) loadMore();
    // Once, when the page opens. After that, scrolling asks.
  }, []);

  const shown = items.filter(({ anime }) => !isKnown(anime));
  if (shown.length === 0 && (page > 0 || hasFailed)) return null;
  return (
    <Sideways title="Coming soon" className={className} onNearEnd={loadMore}>
      {shown.map(({ anime, release }) => tile(anime, sayRelease(release)))}
      {hasMore && <Blanks count={page === 0 ? 16 : 3} />}
    </Sideways>
  );
}
