import { describe, expect, it } from "vitest";
import { type Countries, sayAll, sayHere, toAreas, toHere, toReach } from "./countries";

const offer = (provider_name: string) => ({ provider_name });

describe("toReach", () => {
  const areas = { Netflix: ["US", "JP", "FR"], Crunchyroll: ["US"] };

  it("tells where a service has it, and where it's only the service", () => {
    expect(toReach({ JP: { flatrate: [offer("Netflix")] }, FR: { ads: [offer("Netflix Standard with Ads")] } }, areas)).toEqual({
      Netflix: { on: ["JP", "FR"], off: ["US"] },
    });
  });

  it("leaves out renting, and channels inside another service", () => {
    const offers = { US: { rent: [offer("Amazon Prime Video")], flatrate: [offer("Crunchyroll Amazon Channel")] } };
    expect(toReach(offers, areas)).toEqual({});
  });
});

it("collects every country a service is in", () => {
  const areas = toAreas([
    { ...offer("Amazon Prime Video"), display_priorities: { US: 1, GB: 2 } },
    { ...offer("Amazon Prime Video with Ads"), display_priorities: { US: 9, DE: 1 } },
    { ...offer("Amazon Video"), display_priorities: { FR: 1 } },
  ]);
  expect(areas["Prime Video"]).toEqual(["US", "GB", "DE"]);
});

it("doesn't count Hulu in Japan, which is another company", () => {
  const areas = toAreas([{ ...offer("Hulu"), display_priorities: { US: 1, JP: 1 } }]);
  expect(areas.Hulu).toEqual(["US"]);
  expect(toReach({ US: { flatrate: [offer("Hulu")] }, JP: { flatrate: [offer("Hulu")] } }, areas)).toEqual({ Hulu: { on: ["US"], off: [] } });
});

describe("toHere", () => {
  it.each([
    [{ "cf-ipcountry": "GB", "accept-language": "en-US" }, "GB"],
    [{ "cf-ipcountry": "XX", "accept-language": "en-US" }, null],
    [{ "cf-ipcountry": "T1" }, null],
    [{ "accept-language": "en-US,en;q=0.9" }, "US"],
    [{ "accept-language": "zh-Hant-TW" }, "TW"],
    [{ "accept-language": "en,fr-FR;q=0.9" }, null],
    [{}, null],
  ])("%j is %s", (headers, here) => {
    expect(toHere(new Headers(headers as Record<string, string>))).toBe(here);
  });
});

describe("sayHere", () => {
  const services: Countries["services"] = { Netflix: { on: ["JP"], off: ["US"] }, Hulu: { on: ["US"], off: [] }, Crunchyroll: { on: ["US", "JP"], off: [] } };

  it.each([
    [["Crunchyroll", "Hulu"], "US", "in the US"],
    [["Netflix"], "JP", "in Japan"],
    [["Netflix"], "US", "Not in the US"],
    [["Crunchyroll", "Netflix"], "US", "Not on Netflix in the US"],
    // Nobody knows about Prime Video, so it isn't called missing.
    [["Crunchyroll", "Prime Video"], "US", "On Crunchyroll in the US"],
    [["Netflix", "Prime Video"], "US", "Not on Netflix in the US"],
    [["Prime Video"], "US", null],
    [["Netflix"], "CN", null],
    [["Netflix"], null, null],
  ])("%j from %s: %s", (shown, here, words) => {
    expect(sayHere(shown, { here, services })).toBe(words);
  });
});

describe("sayAll", () => {
  const many = ["US", "GB", "CA", "FR", "DE", "ES", "IT", "BR", "MX", "AU"];

  it("names the countries that have it when there are few", () => {
    expect(sayAll({ on: ["JP", "FR"], off: many })).toBe("Only France, Japan");
  });

  it("names the ones that don't when there are fewer of those", () => {
    expect(sayAll({ on: many, off: ["JP", "IN"] })).toBe("10 countries, but not India, Japan");
  });

  it("doesn't list them all when it's everywhere", () => {
    expect(sayAll({ on: many, off: [] })).toBe("All 10 countries we can check");
  });
});
