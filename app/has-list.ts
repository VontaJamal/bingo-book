import { HAS_LIST } from "../lib/has-list";

const YEAR = 60 * 60 * 24 * 365;

/** Tells the server's first guess for the main address. See home.tsx. */
export const rememberList = (hasList: boolean) => {
  document.cookie = `${HAS_LIST}=yes; path=/; max-age=${hasList ? YEAR : 0}; samesite=lax`;
};
