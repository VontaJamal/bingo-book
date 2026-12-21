/** AniList points shows without a picture at a grey "default" one. We have our own. */
export const isPicture = (url: string | undefined): url is string => !!url && !/\/default\.\w+$/.test(url);
