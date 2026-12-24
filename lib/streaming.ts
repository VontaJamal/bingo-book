/** Where an anime streams, out of the four services most people have. */

export interface Stream {
  service: string;
  href: string;
}

/** A link as AniList has it. People type these in, so the address can be anything. */
export interface StreamLink {
  site: string;
  url: string | null;
  /** Mostly empty. Otherwise "Dub", "Sub", or the only country it's for. */
  notes: string | null;
  isDisabled: boolean | null;
}

/** In the order they're shown. Hulu in Japan is another company, so hulu.jp isn't here. */
const SERVICES = [
  { service: "Crunchyroll", sites: ["Crunchyroll"], hosts: ["crunchyroll.com", "beta.crunchyroll.com"] },
  { service: "Netflix", sites: ["Netflix"], hosts: ["netflix.com"] },
  { service: "Hulu", sites: ["Hulu"], hosts: ["hulu.com"] },
  { service: "Prime Video", sites: ["Amazon Prime Video", "Prime Video"], hosts: ["primevideo.com", "amazon.com"] },
];

/** The address, if it really goes to the service. */
function toHref(url: string | null, hosts: string[]): string | null {
  if (!url || !URL.canParse(url)) return null;
  const address = new URL(url);
  if (!/^https?:$/.test(address.protocol) || !hosts.includes(address.hostname.replace(/^www\./, ""))) return null;
  address.protocol = "https:";
  return address.href;
}

/** One link for each service that has it. One for everybody goes before one for only the dub or the sub. */
export function toStreams(links: StreamLink[]): Stream[] {
  const open = links
    .filter(({ notes, isDisabled }) => !isDisabled && (!notes || /\b(dub|sub)/i.test(notes)))
    .sort((a, b) => Number(Boolean(a.notes)) - Number(Boolean(b.notes)));
  return SERVICES.flatMap(({ service, sites, hosts }) => {
    const href = open.filter(({ site }) => sites.includes(site)).map(({ url }) => toHref(url, hosts)).find((found) => found !== null);
    return href ? [{ service, href }] : [];
  });
}
