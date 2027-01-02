import type { Person } from "./village";
import { matches, wordsOf } from "./search";

/** Someone you're connected with. */
export type Villager = Pick<Person, "name" | "handle" | "four">;
export interface Neighbor extends Villager {
  /** How many shows both of you like: on Mt. Rushmore, or graded B or higher. */
  likes: number;
}

/** People you put together yourself, like "Family". Nobody else can see that you did. */
export interface Group {
  id: string;
  name: string;
  handles: string[];
}

export const SORTS = { newest: "Newest", alike: "Most like you", name: "A to Z" } as const;
export type Sort = keyof typeof SORTS;
export const isSort = (value: unknown): value is Sort => typeof value === "string" && Object.hasOwn(SORTS, value);

/** How many people of their village someone has on their own page. */
export const MOST_FRONT = 4;
export const MOST_GROUP_NAME = 30;
export const MOST_GROUPS = 30;
/** Far more than a page can show, and few enough to read at once. */
const MOST_IN_GROUP = 2000;

/** The people to show. They come with the newest first. */
export function arrange(people: Neighbor[], { find, sort, only }: { find: string; sort: Sort; only?: readonly string[] | undefined }): Neighbor[] {
  const inGroup = only && new Set(only);
  const shown = people.filter(({ name, handle }) => (!inGroup || inGroup.has(handle)) && (wordsOf(find).length === 0 ? find.trim() === "" || name.toLowerCase().includes(find.trim().toLowerCase()) : matches(name, find)));
  if (sort === "alike") return shown.sort((a, b) => b.likes - a.likes);
  return sort === "name" ? shown.sort((a, b) => a.name.localeCompare(b.name)) : shown;
}

/** Without an id it's a new group. */
export interface SaveGroup {
  id?: string;
  name: string;
  handles: string[];
}
export interface SavedGroup {
  id: string;
}

const isId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 60;

/** Reads what a browser sent, or null when it isn't something the page would send. */
export function readGroup(value: unknown): SaveGroup | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, handles } = value as Partial<Record<keyof SaveGroup, unknown>>;
  if (id !== undefined && !isId(id)) return null;
  if (typeof name !== "string" || !Array.isArray(handles) || handles.length > MOST_IN_GROUP || !handles.every(isId)) return null;
  const tidy = name.replace(/[\p{C}\s]+/gu, " ").trim();
  return tidy === "" || tidy.length > MOST_GROUP_NAME ? null : { ...(id !== undefined && { id }), name: tidy, handles: [...new Set(handles)] };
}
export const readId = (value: unknown): string | null => {
  const id = typeof value === "object" && value !== null && "id" in value ? value.id : null;
  return isId(id) ? id : null;
};
/** Who someone picked for their own page, in that order. */
export function readFront(value: unknown): string[] | null {
  const handles = typeof value === "object" && value !== null && "handles" in value ? value.handles : null;
  return Array.isArray(handles) && handles.length <= MOST_FRONT && handles.every(isId) ? [...new Set(handles)] : null;
}
