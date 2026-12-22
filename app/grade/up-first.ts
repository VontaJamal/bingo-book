/** The show someone asked to grade, so grading starts with that one. It lasts until they leave the grading page or reload. */
let name: string | undefined;

export const upFirst = (): string | undefined => name;
export const setUpFirst = (next: string | undefined) => {
  name = next;
};
