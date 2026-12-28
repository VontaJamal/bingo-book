/** Saves the email services that hand out addresses for a few minutes to data/throwaway-emails.json: `npm run emails`. */
import { writeFile } from "node:fs/promises";

// Public domain (CC0), and kept up to date by the people behind it.
const LIST = "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";

const response = await fetch(LIST);
if (!response.ok) throw new Error(`The list answered ${response.status}`);

const domains = (await response.text()).split("\n").map((line) => line.trim().toLowerCase()).filter((line) => /^[a-z0-9.-]+\.[a-z0-9-]+$/.test(line));
if (domains.length < 1000) throw new Error("That can't be the whole list");

// One line for each, so a change is easy to see.
await writeFile(new URL("../data/throwaway-emails.json", import.meta.url), `[\n${domains.map((domain) => JSON.stringify(domain)).join(",\n")}\n]\n`);
console.log(`${domains.length} saved`);
