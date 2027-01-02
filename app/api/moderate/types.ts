/** Unblocking also lets someone whose account was deleted sign up again. */
export type ModerateRequest = { action: "block" | "delete"; handle: string } | { action: "unblock"; id: string } | ReportRequest;
/** The owner is done with a report, and takes what it's about off the site first if it has to go. */
export type ReportRequest = { action: "done" | "take down" | "end club"; id: string };
