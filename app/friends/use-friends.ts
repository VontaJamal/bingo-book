import { type FriendsRequest, MOST_FRIENDS, type Refusal } from "../../lib/friends";
import { useLink } from "../use-link";

const REASONS: Record<Refusal, string> = {
  "not for you": "This doesn’t work with your account.",
  "no name": "Pick your name first.",
  held: "Your profile has to be approved first.",
  "parent first": "Connect a parent first, on your profile.",
  gone: "That doesn’t work anymore. It takes a new link.",
  yours: "This is your own link. Send it to a friend.",
  already: "You’re friends already.",
  "too many": `That’s too many right now. Someone can have ${MOST_FRIENDS} friends here. If you have fewer, make a new link.`,
  "wrong code": "Those aren’t the numbers. Check them again.",
  stopped: "A parent said no to this one. They have to allow it first.",
};

export const useFriends = () => useLink<FriendsRequest, { key?: string; name?: string }, Refusal>("/api/friends", REASONS);
