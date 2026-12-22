/** Whether this runs on Cloudflare, and not on someone's computer. */
export const IS_WORKER = navigator.userAgent === "Cloudflare-Workers";
