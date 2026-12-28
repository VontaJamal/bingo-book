import { type Anime, type AnimeDetails, fetchDetails } from "../../lib/catalog";
import { loadSeasons } from "../use-seasons";

const known = new Map<number, Anime>();
const answers = new Map<number, AnimeDetails>();
const asked = new Map<number, Promise<AnimeDetails>>();

/** What the catalog said about an anime since the site was opened, so going back to its page doesn't wait again. */
export const detailsOf = (id: number): AnimeDetails | undefined => answers.get(id);

/** Asks the catalog once, however many ask at the same time. */
export function loadDetails(id: number): Promise<AnimeDetails> {
  const answer = answers.get(id);
  if (answer) return Promise.resolve(answer);
  const before = asked.get(id);
  if (before) return before;
  // The seasons come with the site, and the page has a row of them, so they come in together.
  const request = Promise.all([fetchDetails(id), loadSeasons()])
    .then(([details]) => {
      answers.set(id, details);
      return details;
    })
    .finally(() => asked.delete(id));
  asked.set(id, request);
  return request;
}

/** Keeps an anime that's about to be opened, so its page has a cover and a title right away. The rest is asked for during the click. */
export function remember(anime: Anime, href = "/anime") {
  known.set(anime.id, anime);
  // The pages of the owner's shows have theirs already.
  if (href.startsWith("/anime")) loadDetails(anime.id).catch(() => {}); // The page asks again, and says when it doesn't work.
}

export const recall = (id: number): Anime | undefined => known.get(id);
