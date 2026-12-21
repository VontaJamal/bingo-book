/**
 * The shows from the grading run that just ended, so the rankings can point them out.
 * It lasts until someone leaves the rankings or reloads.
 */
let names: string[] = [];

export const justGraded = (): string[] => names;
export const setJustGraded = (next: string[]) => {
  names = next;
};
