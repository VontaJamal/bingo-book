import { type Card, group, isSameStory } from "./group";
import { isInFranchise, nameAll, showsIn } from "./match";
import type { News } from "./story";

/** The news about one anime and its franchise, with the same news on one card. What several sites wrote about comes first, then the newest. */
export function newsAbout(stories: News[], { id, label }: { id: number | null; label: string }): Card[] {
  const named = nameAll([{ label }]);
  const theirs = stories.filter((story) =>
    (id !== null && story.coming?.anime.id === id) || showsIn(story, named).length > 0 || isInFranchise(story, label));
  const cards = group(theirs, ({ names, coming }) => [label, ...names, ...(coming ? [coming.anime.title] : [])], isSameStory);
  return cards.sort((a, b) => b.also.length - a.also.length || b.news.at - a.news.at);
}
