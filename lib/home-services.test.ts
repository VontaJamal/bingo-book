import { describe, expect, it } from "vitest";
import { toCovered, toHere, toHomeServices } from "./home-services";

const offer = (provider_name: string) => ({ provider_name });

describe("toHomeServices", () => {
  const covered = ["US", "JP", "FR"];
  const offers = {
    US: { flatrate: [offer("Crunchyroll"), offer("Crunchyroll Amazon Channel")], ads: [offer("Hulu")], rent: [offer("Amazon Prime Video")] },
    JP: { flatrate: [offer("Netflix Standard with Ads"), offer("Hulu")] },
  };

  it.each([
    ["US", ["Crunchyroll", "Hulu"]],
    ["JP", ["Netflix"]],
    ["FR", []],
    ["KP", null],
  ])("in %s it's on %j", (country, services) => {
    expect(toHomeServices(offers, covered, country)).toEqual(services);
  });

  it("doesn't know when none of the services has it anywhere", () => {
    expect(toHomeServices({}, covered, "US")).toBeNull();
    expect(toHomeServices({ US: { flatrate: [offer("Tubi TV")] } }, covered, "US")).toBeNull();
  });
});

it("collects every country there are facts about", () => {
  expect(toCovered([{ ...offer("Netflix"), display_priorities: { US: 1, GB: 2 } }, { ...offer("Hulu"), display_priorities: { US: 9 } }])).toEqual(["US", "GB"]);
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
