/** Unblocking also lets someone whose account was deleted sign up again. */
export type ModerateRequest = { action: "block" | "delete"; handle: string } | { action: "unblock"; id: string };
