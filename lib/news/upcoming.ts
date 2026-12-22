import { type Anime, ask, toTitle, whenFree } from "../catalog";
import { mentions, toWords } from "./match";
import type { Story, Upcoming } from "./story";

const PAGES = 4;
const PER_PAGE = 50; // AniList's maximum

interface Entry {
  id: number;
  title: { english: string | null; romaji: string | null };
  synonyms: string[];
  genres: string[];
  startDate: { year: number | null };
  coverImage: { large: string; color: string | null };
  relations: { edges: { relationType: string; node: { type: string } }[] };
}

export interface NamedUpcoming extends Upcoming {
  titles: string[];
}

const toUpcoming = ({ id, title, synonyms, genres, startDate, coverImage }: Entry): NamedUpcoming => {
  const anime: Anime = { id, title: toTitle({ title }), cover: coverImage.large, color: coverImage.color, year: startDate.year, isSequel: false };
  return { anime, genres, titles: [title.english, title.romaji, ...synonyms].filter((name) => name !== null) };
};

/** The announced anime people are waiting for the most. Sequels are left out, because those belong to a show people know. */
export async function fetchUpcoming(signal: AbortSignal): Promise<NamedUpcoming[]> {
  const found: Entry[] = [];
  for (let page = 1; page <= PAGES; page += 1) {
    const { Page } = await ask<{ Page: { media: Entry[] } }>(
      `query ($page: Int) { Page(page: $page, perPage: ${PER_PAGE}) { media(type: ANIME, isAdult: false, status: NOT_YET_RELEASED, sort: [POPULARITY_DESC]) {
        id title { english romaji } synonyms genres startDate { year } coverImage { large color } relations { edges { relationType(version: 2) node { type } } }
      } } }`,
      { page },
      signal,
    );
    found.push(...Page.media);
  }
  return found
    .filter(({ relations }) => !relations.edges.some(({ relationType, node }) => relationType === "PREQUEL" && node.type === "ANIME"))
    .map(toUpcoming);
}

/** The genres of anime, for the ones whose genres aren't saved with the site. */
export async function fetchGenres(ids: number[], signal: AbortSignal): Promise<Map<number, string[]>> {
  const { Page } = await whenFree(
    () => ask<{ Page: { media: Pick<Entry, "id" | "genres">[] } }>(`query ($ids: [Int]) { Page(perPage: ${PER_PAGE}) { media(id_in: $ids) { id genres } } }`, { ids: ids.slice(0, PER_PAGE) }, signal),
    signal,
  );
  return new Map(Page.media.map(({ id, genres }) => [id, genres]));
}

/** The upcoming anime a headline is about. One word can mean anything, so it only counts at the start. */
export function upcomingIn({ title }: Pick<Story, "title">, upcoming: NamedUpcoming[]): Upcoming | null {
  const headline = toWords(title);
  const found = upcoming.find(({ titles }) =>
    titles.some((name) =>
      [name, name.split(/:\s/)[0] ?? name].map(toWords).some((words) =>
        words.length > 1 ? mentions(headline, words) : name.length > 4 && mentions(headline.slice(0, 2), words))));
  return found ? { anime: found.anime, genres: found.genres } : null;
}
