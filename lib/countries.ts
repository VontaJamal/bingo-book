/** Which countries a service has an anime in. Countries are two letters, like US. */

/** What's known about one service. */
export interface Reach {
  /** Where it has the anime. */
  on: string[];
  /** Where the service is, but without the anime. */
  off: string[];
}

export interface Countries {
  /** Where the visitor probably is. */
  here: string | null;
  /** By the names in lib/streaming.ts. A service nobody has facts about isn't in it. */
  services: Record<string, Reach>;
}

/** The names TMDB has for each service. Channels sold inside another service aren't the service itself. */
const NAMES: Record<string, RegExp> = {
  Crunchyroll: /^Crunchyroll$/,
  Netflix: /^Netflix( (basic|Standard) with Ads)?$/i,
  Hulu: /^Hulu$/,
  "Prime Video": /^Amazon Prime Video( with Ads)?$/,
};

/** Hulu in Japan is another company, and its shows aren't at the address the button opens. */
const isSame = (service: string, country: string) => service !== "Hulu" || country !== "JP";

export interface Offer { provider_name: string }

/** Where to watch one film or season, by country, as TMDB has it. Renting and buying are left out. */
export type Offers = Record<string, { flatrate?: Offer[]; free?: Offer[]; ads?: Offer[] }>;

/** A service, with every country it's in. */
export interface Provider extends Offer { display_priorities: Record<string, number> }

/** The countries of each service. */
export type Areas = Record<string, string[]>;

export const toAreas = (providers: Provider[]): Areas =>
  Object.fromEntries(
    Object.entries(NAMES).map(([service, name]) => [
      service,
      [...new Set(providers.filter(({ provider_name }) => name.test(provider_name)).flatMap(({ display_priorities }) => Object.keys(display_priorities)))].filter((country) => isSame(service, country)),
    ]),
  );

/** A service without a single country is left out, because that's more likely a gap in the facts than the truth. */
export function toReach(offers: Offers, areas: Areas): Record<string, Reach> {
  return Object.fromEntries(
    Object.entries(NAMES).flatMap(([service, name]) => {
      const on = Object.keys(offers).filter((country) => {
        const { flatrate = [], free = [], ads = [] } = offers[country]!;
        return isSame(service, country) && [...flatrate, ...free, ...ads].some(({ provider_name }) => name.test(provider_name));
      });
      return on.length > 0 ? [[service, { on, off: (areas[service] ?? []).filter((country) => !on.includes(country)) }]] : [];
    }),
  );
}

const isCountry = (code: string | null | undefined): code is string => !!code && /^[A-Z]{2}$/.test(code) && code !== "XX";

/** Where a visitor probably is, without asking them: Cloudflare says it, or else the browser's language does, like en-US. */
export function toHere(headers: Headers): string | null {
  const said = headers.get("cf-ipcountry");
  if (said) return isCountry(said) ? said : null;
  const region = headers.get("accept-language")?.match(/^[a-z]{2,3}(?:-[A-Z][a-z]{3})?-([A-Z]{2})\b/)?.[1];
  return isCountry(region) ? region : null;
}

const names = new Intl.DisplayNames("en", { type: "region", style: "short" });
export const toName = (country: string) => names.of(country) ?? country;

const WITH_THE = new Set(["US", "GB", "AE", "NL", "PH", "DO", "BS", "CF", "MV", "TC"]);
const inside = (country: string) => `in ${WITH_THE.has(country) ? "the " : ""}${toName(country)}`;

/** What follows the buttons, for where the visitor is, like "in the US". Null when nobody knows. */
export function sayHere(shown: string[], { here, services }: Countries): string | null {
  if (!here) return null;
  const yes = shown.filter((service) => services[service]?.on.includes(here));
  const no = shown.filter((service) => services[service]?.off.includes(here));
  if (no.length > 0) return no.length === shown.length ? `Not ${inside(here)}` : `Not on ${no.join(" or ")} ${inside(here)}`;
  if (yes.length === 0) return null;
  return yes.length === shown.length ? inside(here) : `On ${yes.join(" and ")} ${inside(here)}`;
}

/** Every country of one service: the ones with the anime, or the ones without it when those are fewer. */
export function sayAll({ on, off }: Reach): string {
  const list = (countries: string[]) => countries.map(toName).sort((a, b) => a.localeCompare(b, "en")).join(", ");
  if (off.length === 0 && on.length > 8) return `All ${on.length} countries we can check`;
  if (off.length < on.length && on.length > 8) return `${on.length} countries, but not ${list(off)}`;
  return `Only ${list(on)}`;
}
