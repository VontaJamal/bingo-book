import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False while the page is being built, when nobody's lists are known yet. Until then, `if-` and `unless-` in globals.css pick what shows. */
export const useIsHere = (): boolean => useSyncExternalStore(never, () => true, () => false);
