/** What's popular is everything, most popular first, so it says nothing more next to another category. */
const ALONE = "popular";

/**
 * What's picked after someone presses a category: it's added, or taken off when it was on. Of each list in `oneOf`
 * only one can be on, because nothing is in two of those, so the new one takes the other's place.
 */
export function toggleCategory<Id extends string>(picked: readonly Id[], id: Id, oneOf: readonly (readonly Id[])[] = []): Id[] {
  if (picked.includes(id)) return picked.filter((one) => one !== id);
  if (id === ALONE) return [id];
  return [...picked.filter((one) => one !== ALONE && !oneOf.some((list) => list.includes(one) && list.includes(id))), id];
}

/** "Romance + Comedy", in the order of the whole list, so it says the same whichever was picked first. */
export const sayCategories = <Id extends string>(picked: readonly Id[], categories: readonly { id: Id; name: string }[]): string =>
  categories.filter(({ id }) => picked.includes(id)).map(({ name }) => name).join(" + ");
