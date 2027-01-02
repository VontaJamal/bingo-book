/** What can be wrong with what someone wrote, who they are or what a club is called. */
export const WHYS = {
  hate: "Hateful or bullying",
  sexual: "Sexual",
  threat: "Threatening",
  contact: "Asks for private info, or to talk somewhere else",
  other: "Something else",
} as const;
export type Why = keyof typeof WHYS;
export const isWhy = (value: unknown): value is Why => typeof value === "string" && Object.hasOwn(WHYS, value);

/** What someone reports in a club: what a member wrote about a show, a person, or the club and its name. */
export type Reported = { kind: "take"; round: string; handle: string } | { kind: "person"; handle: string } | { kind: "club" };
