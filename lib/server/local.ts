import { IS_WORKER } from "./worker";

const { BETTER_AUTH_URL, NODE_ENV } = process.env;

/** Whether this runs on someone's computer, also with a finished build. */
export const IS_LOCAL = !IS_WORKER && (NODE_ENV === "development" || /^http:\/\/localhost(:\d+)?\/?$/.test(BETTER_AUTH_URL ?? ""));
