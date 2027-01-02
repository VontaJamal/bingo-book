import { type FamilyRequest, MOST_KIDS, MOST_PARENTS, type Refusal } from "../../lib/family";
import { useLink } from "../use-link";

const REASONS: Record<Refusal, string> = {
  "not for you": "This doesn’t work with your account.",
  "no name": "Pick your name first.",
  held: "Your profile has to be approved first.",
  gone: "That link was already used, or it ran out. It takes a new one.",
  already: "You can already see this profile.",
  "too many": `That’s the most there can be: ${MOST_PARENTS} parents for one person, and ${MOST_KIDS} kids for one parent.`,
  "wrong code": "Those aren’t the numbers. Check them again.",
};

export const useFamily = () => useLink<FamilyRequest, { key?: string }, Refusal>("/api/family", REASONS);
