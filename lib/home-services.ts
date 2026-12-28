/** Which services have an anime in the visitor's country. Countries are two letters, like US. */

/** The names TMDB has for each service in lib/streaming.ts. Channels sold inside another service aren't the service itself. */
const NAMES: Record<string, RegExp> = {
  Crunchyroll: /^Crunchyroll$/,
  Netflix: /^Netflix( (basic|Standard) with Ads)?$/i,
  Hulu: /^Hulu$/,
  "Prime Video": /^Amazon Prime Video( with Ads)?$/,
};

interface Offer { provider_name: string }

/** Where to watch one film or season, by country, as TMDB has it. Renting and buying are left out. */
export type Offers = Record<string, { flatrate?: Offer[]; free?: Offer[]; ads?: Offer[] }>;

/** A service, with every country it's in. */
export interface Provider extends Offer { display_priorities: Record<string, number> }

/** Every country TMDB has facts about. */
export const toCovered = (providers: Provider[]): string[] => [...new Set(providers.flatMap(({ display_priorities }) => Object.keys(display_priorities)))];

function servicesIn(country: string, offers: Offers): string[] {
  const { flatrate = [], free = [], ads = [] } = offers[country] ?? {};
  const has = (name: RegExp) => [...flatrate, ...free, ...ads].some(({ provider_name }) => name.test(provider_name));
  // Hulu in Japan is another company.
  return Object.keys(NAMES).filter((service) => has(NAMES[service]!) && !(service === "Hulu" && country === "JP"));
}

/** The services that have it there. Null when nobody knows, and having it nowhere at all is more likely a gap in the facts than the truth. */
export function toHomeServices(offers: Offers, covered: string[], country: string): string[] | null {
  if (!covered.includes(country) || !Object.keys(offers).some((one) => servicesIn(one, offers).length > 0)) return null;
  return servicesIn(country, offers);
}

const isCountry = (code: string | null | undefined): code is string => !!code && /^[A-Z]{2}$/.test(code) && code !== "XX";

/** Where a visitor probably is, without asking them: Cloudflare says it, or else the browser's language does, like en-US. */
export function toHere(headers: Headers): string | null {
  const said = headers.get("cf-ipcountry");
  if (said) return isCountry(said) ? said : null;
  const region = headers.get("accept-language")?.match(/^[a-z]{2,3}(?:-[A-Z][a-z]{3})?-([A-Z]{2})\b/)?.[1];
  return isCountry(region) ? region : null;
}
