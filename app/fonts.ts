import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo";

/** The two every page starts with, so they load along with it instead of after its styles. */
export const FIRST_FONTS = [
  new URL("@fontsource/anton/files/anton-latin-400-normal.woff2", import.meta.url).href,
  new URL("@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2", import.meta.url).href,
];
