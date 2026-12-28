import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { print } from "../board/grade-mark";

/** Why there's a row of suggestions for a show. */
export const because = (show: Show, grade: Grade | undefined): string =>
  grade ? `Because you gave ${show.label} ${/^[SAF]/.test(grade) ? "an" : "a"} ${print(grade)}` : `Because ${show.label} is on your Mt. Rushmore`;
