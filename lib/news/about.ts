import { type Card, group, isSameStory } from "./group";
import { isInFranchise, nameAll, showsIn } from "./match";
import type { News } from "./story";

/** The news about one anime and its franchise, newest first, with the same news on one card. */
export function newsAbout(stories: News[], { id, label }: { id: number | null; label: string }): Card[] {
  const named = nameAll([{ label }]);
  const theirs = stories.filter((story) =>
    (id !== null && story.coming?.anime.id === id) || showsIn(story, named).length > 0 || isInFranchise(story, label));
  return group(theirs, ({ names, coming }) => [label, ...names, ...(coming ? [coming.anime.title] : [])], isSameStory);
}
