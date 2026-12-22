/** AniList points shows without a picture at a grey "default" one. We have our own. */
export const isPicture = (url: string | undefined): url is string => !!url && !/\/default\.\w+$/.test(url);

/** What shows while a cover loads: a dark block with a little of the cover's own colour. */
export const toTint = (color: string | null | undefined): string => (color ? `color-mix(in oklab, ${color} 24%, #141418)` : "#1b1b20");
