/** Grading picked shows one after another. The names are in the order they were met. */
export interface Run {
  /** Graded or skipped, oldest first. */
  past: string[];
  /** To show before anything new: the one on screen once it's graded, and those someone went back past. */
  ahead: string[];
}

export const NEW_RUN: Run = { past: [], ahead: [] };

/** What's still to come, starting with the show on screen. */
export const toCome = ({ past, ahead }: Run, ungraded: string[]): string[] => [
  ...ahead,
  ...ungraded.filter((name) => !past.includes(name) && !ahead.includes(name)),
];

/** Keeps a show on screen, even though it has a grade now. */
export const hold = ({ past, ahead }: Run, name: string): Run => ({ past, ahead: [name, ...ahead.filter((other) => other !== name)] });

/** Leaves a show behind, with a grade or without. */
export const pass = ({ past, ahead }: Run, name: string): Run => ({ past: [...past, name], ahead: ahead.filter((other) => other !== name) });

/** Back to the show before. */
export function back({ past, ahead }: Run, current: string | undefined): Run {
  const before = past.at(-1);
  if (before === undefined) return { past, ahead };
  const rest = current === undefined || ahead.includes(current) ? ahead : [current, ...ahead];
  return { past: past.slice(0, -1), ahead: [before, ...rest] };
}

/** Takes a show out of the run. */
export const leaveOut = ({ past, ahead }: Run, name: string): Run => ({
  past: past.filter((other) => other !== name),
  ahead: ahead.filter((other) => other !== name),
});
